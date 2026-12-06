import gc
import logging
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)


def _sigmoid(x: np.ndarray) -> np.ndarray:
    x_clipped = np.clip(x, -30.0, 30.0)
    return 1.0 / (1.0 + np.exp(-x_clipped))


class StockLSTM:
    """Lightweight pure-NumPy 1-layer LSTM + linear head (replaces PyTorch to fit 512MB RAM)."""

    def __init__(
        self,
        input_dim: int,
        hidden_dim: int = 32,
        num_layers: int = 1,
        output_dim: int = 1,
        is_classifier: bool = False,
        seed: int = 42,
    ):
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        self.output_dim = output_dim
        self.is_classifier = is_classifier

        rng = np.random.default_rng(seed)
        limit_ih = np.sqrt(6.0 / (input_dim + hidden_dim))
        limit_hh = np.sqrt(6.0 / (hidden_dim + hidden_dim))
        limit_fc = np.sqrt(6.0 / (hidden_dim + output_dim))

        self.W_ih = rng.uniform(-limit_ih, limit_ih, (input_dim, 4 * hidden_dim)).astype(np.float32)
        self.W_hh = rng.uniform(-limit_hh, limit_hh, (hidden_dim, 4 * hidden_dim)).astype(np.float32)
        self.b = np.zeros(4 * hidden_dim, dtype=np.float32)
        # Initialize forget gate bias to 1.0 for stable gradient flow
        self.b[hidden_dim : 2 * hidden_dim] = 1.0

        self.W_fc = rng.uniform(-limit_fc, limit_fc, (hidden_dim, output_dim)).astype(np.float32)
        self.b_fc = np.zeros(output_dim, dtype=np.float32)

    def forward_with_cache(self, x: np.ndarray):
        """Forward pass over sequence batch x of shape (B, T, D)."""
        B, T, _ = x.shape
        H = self.hidden_dim
        h = np.zeros((B, H), dtype=np.float32)
        c = np.zeros((B, H), dtype=np.float32)

        caches = []
        for t in range(T):
            x_t = x[:, t, :]
            h_prev = h
            c_prev = c
            pre = x_t @ self.W_ih + h_prev @ self.W_hh + self.b
            i = _sigmoid(pre[:, :H])
            f = _sigmoid(pre[:, H : 2 * H])
            g = np.tanh(pre[:, 2 * H : 3 * H])
            o = _sigmoid(pre[:, 3 * H :])
            c = f * c_prev + i * g
            tanh_c = np.tanh(c)
            h = o * tanh_c
            caches.append((x_t, h_prev, c_prev, i, f, g, o, tanh_c))

        logits = h @ self.W_fc + self.b_fc
        out = _sigmoid(logits) if self.is_classifier else logits
        return out, h, caches

    def predict(self, x: np.ndarray) -> np.ndarray:
        out, _, _ = self.forward_with_cache(x.astype(np.float32, copy=False))
        return out.reshape(-1)


def create_sequences(X: np.ndarray, y: np.ndarray, seq_len: int = 20):
    xs, ys = [], []
    for i in range(len(X) - seq_len):
        xs.append(X[i : i + seq_len])
        ys.append(y[i + seq_len])
    return np.asarray(xs, dtype=np.float32), np.asarray(ys, dtype=np.float32)


def train_and_predict_lstm(
    df_train_features: pd.DataFrame,
    y_train_raw: pd.Series,
    df_test_features: pd.DataFrame,
    feature_cols: list[str],
    seq_len: int = 20,
    is_classifier: bool = False,
    epochs: int = 10,
    lr: float = 0.005,
    batch_size: int = 16,
) -> np.ndarray:
    """
    Fits standard scaler on train data, constructs sequences, trains a pure-NumPy LSTM on CPU,
    and returns predictions for the test features without loading PyTorch.
    """
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(df_train_features[feature_cols]).astype(np.float32)
    X_test_scaled = scaler.transform(df_test_features[feature_cols]).astype(np.float32)

    y_train_np = y_train_raw.to_numpy(dtype=np.float32)
    X_train_seq, y_train_seq = create_sequences(X_train_scaled, y_train_np, seq_len)

    if len(X_train_seq) == 0:
        logger.warning("Train sequence set empty, reducing seq_len to 5")
        seq_len = min(5, max(1, len(X_train_scaled) - 1))
        X_train_seq, y_train_seq = create_sequences(X_train_scaled, y_train_np, seq_len)

    if len(X_train_seq) == 0:
        fallback_val = float(np.mean(y_train_np)) if len(y_train_np) else (0.5 if is_classifier else 0.0)
        return np.full(len(X_test_scaled), fallback_val, dtype=np.float32)

    X_combined = np.vstack([X_train_scaled[-seq_len:], X_test_scaled])
    X_test_seq = np.asarray(
        [X_combined[i : i + seq_len] for i in range(len(X_test_scaled))],
        dtype=np.float32,
    )

    model = StockLSTM(
        input_dim=len(feature_cols),
        hidden_dim=32,
        num_layers=1,
        output_dim=1,
        is_classifier=is_classifier,
        seed=42,
    )

    params = [model.W_ih, model.W_hh, model.b, model.W_fc, model.b_fc]
    m_adam = [np.zeros_like(p) for p in params]
    v_adam = [np.zeros_like(p) for p in params]
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    step = 0

    rng = np.random.default_rng(42)
    dataset_size = len(X_train_seq)
    H = model.hidden_dim
    y_train_col = y_train_seq.reshape(-1, 1)

    for _ in range(epochs):
        perm = rng.permutation(dataset_size)
        for i in range(0, dataset_size, batch_size):
            idx = perm[i : i + batch_size]
            batch_x = X_train_seq[idx]
            batch_y = y_train_col[idx]
            bs = len(batch_x)

            out, h_last, caches = model.forward_with_cache(batch_x)

            # Loss gradient w.r.t. linear output logits
            if is_classifier:
                dlogits = (out - batch_y) / bs
            else:
                dlogits = (2.0 * (out - batch_y)) / bs

            dW_fc = h_last.T @ dlogits
            db_fc = dlogits.sum(axis=0)
            dh = dlogits @ model.W_fc.T
            dc_next = np.zeros((bs, H), dtype=np.float32)

            dW_ih = np.zeros_like(model.W_ih)
            dW_hh = np.zeros_like(model.W_hh)
            db = np.zeros_like(model.b)

            for x_t, h_prev, c_prev, ig, fg, gg, og, tanh_c in reversed(caches):
                do = dh * tanh_c
                dpre_o = do * og * (1.0 - og)

                dc = dh * og * (1.0 - tanh_c * tanh_c) + dc_next
                df = dc * c_prev
                dpre_f = df * fg * (1.0 - fg)

                di = dc * gg
                dpre_i = di * ig * (1.0 - ig)

                dg = dc * ig
                dpre_g = dg * (1.0 - gg * gg)

                dpre = np.concatenate([dpre_i, dpre_f, dpre_g, dpre_o], axis=1)
                dW_ih += x_t.T @ dpre
                dW_hh += h_prev.T @ dpre
                db += dpre.sum(axis=0)

                dh = dpre @ model.W_hh.T
                dc_next = dc * fg

            grads = [dW_ih, dW_hh, db, dW_fc, db_fc]
            step += 1
            b1_corr = 1.0 - beta1**step
            b2_corr = 1.0 - beta2**step
            for p, g, m, v in zip(params, grads, m_adam, v_adam):
                g_clipped = np.clip(g, -1.0, 1.0)
                m[:] = beta1 * m + (1.0 - beta1) * g_clipped
                v[:] = beta2 * v + (1.0 - beta2) * (g_clipped * g_clipped)
                m_hat = m / b1_corr
                v_hat = v / b2_corr
                p -= lr * m_hat / (np.sqrt(v_hat) + eps)

    preds = model.predict(X_test_seq).copy()

    del model, params, m_adam, v_adam, X_train_seq, y_train_seq, X_test_seq, X_combined
    gc.collect()
    return preds
