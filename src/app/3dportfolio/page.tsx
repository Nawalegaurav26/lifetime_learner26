import type { Metadata } from "next";
import PortfolioWorldLoader from "@/components/world3d/PortfolioWorldLoader";

export const metadata: Metadata = {
  title: "3D Interactive Portfolio | Gaurav Raju Nawale",
  description:
    "Explore Gaurav Raju Nawale's gamified 3D physics portfolio — drive around to discover About, CertiOwn & Projects, Experience, and Contact.",
  openGraph: {
    title: "3D Interactive Portfolio | Gaurav Raju Nawale",
    description: "Driveable 3D physics portfolio world for Gaurav Raju Nawale.",
    url: "https://www.gauravnawale.in/3dportfolio",
    type: "website",
  },
};

export default function ThreeDPortfolioPage() {
  return <PortfolioWorldLoader />;
}
