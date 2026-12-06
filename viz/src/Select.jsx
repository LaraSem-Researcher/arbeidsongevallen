// Dropdown of measures, grouped by theme.
export default function MeasureSelect({ label, value, onChange, measures, allowNone = false }) {
  const groups = [...new Set(measures.map((m) => m.group))];
  return (
    <label className="control">
      <span>{label}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        {allowNone && <option value="">(geen)</option>}
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {measures.filter((m) => m.group === g).map((m) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
