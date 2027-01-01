import { Dropdown } from "./components/ui/Dropdown";
export const colors = ["#ef5265", "#ff994a", "#6559ed", "#43bca4"];
export function select(
  value: string,
  options: string[],
  set: (s: string) => void,
  label: string,
) {
  return (
    <Dropdown value={value} options={options} onChange={set} label={label} />
  );
}
export function dot(i: number) {
  return <i style={{ background: colors[i] }} />;
}
