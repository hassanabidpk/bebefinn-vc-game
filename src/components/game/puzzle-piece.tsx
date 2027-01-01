import { useId } from "react";
import { gridFor, piecePath, type Size } from "@/lib/puzzle-time";

interface PieceProps {
  id: number;
  size: Size;
  image: string;
  ghost?: boolean;
}

export function PuzzlePiece({ id, size, image, ghost = false }: PieceProps) {
  const clip = useId();
  const { columns, rows } = gridFor(size);
  const path = piecePath(id, size);
  return <svg className="jig-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><clipPath id={clip}><path d={path}/></clipPath></defs>
    <path d={path} fill={ghost ? "#fffbe0" : "white"}/>
    <image href={image} clipPath={`url(#${clip})`} opacity={ghost ? .33 : 1}
      x={-(id % columns)*100} y={-Math.floor(id/columns)*100}
      width={columns*100} height={rows*100} preserveAspectRatio="none"/>
    <path d={path} className="jig-edge" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
  </svg>;
}
