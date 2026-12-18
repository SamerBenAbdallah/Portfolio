import { PortfolioBootstrap } from "./portfolio/PortfolioBootstrap";

export const revalidate = 300;

export default function Home() {
  return <PortfolioBootstrap />;
}
