// Sample records were added by nobody
export const SAMPLE_DATA = "Sample data";

export default function AddedBy({ name }: { name: string | null }) {
  return <p className="hint text-xs">{name ? `Added by ${name}` : SAMPLE_DATA}</p>;
}
