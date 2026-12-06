import Loading3DScene from "@/components/Loading3DScene";

export default function AppLoading() {
  return (
    <Loading3DScene
      variant="fullscreen"
      title="Loading CROOKED Terminal"
      subtitle="Preparing NSE/BSE live feeds, indicators, and ML intelligence…"
    />
  );
}
