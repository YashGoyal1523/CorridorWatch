// A real on/off switch (track + sliding thumb) instead of a button whose
// label text changes - the visual state now matches what's actually toggling.
export default function Switch({ checked, onChange, offLabel, onLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex w-full items-center justify-between gap-3 border-none bg-transparent p-0 text-left hover:border-none hover:bg-transparent"
    >
      <span className="text-sm">{checked ? onLabel : offLabel}</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-white/15"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}
