import { OverlayView } from "@/features/overlay";

import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Seleccionar sede",
    description: "Elige la sede con la que deseas trabajar",
};

export default function Home() {
    return (
        <OverlayView />
    );
}
