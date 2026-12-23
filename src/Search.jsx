import { useEffect, useState, useRef } from "react";
import { cities, id } from "./weather";
export default function Search({ label, onPick }) {
  const [term, set] = useState(""),
    [items, list] = useState([]),
    [message, say] = useState(""),
    [active, focus] = useState(-1);
  const pending = useRef(null);
  function clear() {
    pending.current?.abort();
    list([]);
    focus(-1);
    say("");
  }
  function choose(p) {
    clear();
    set("");
    onPick(p);
  }
  async function find(value, submit) {
    clear();
    if (value.trim().length < 2) {
      if (submit) say("Enter at least two letters.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    say("Looking up cities…");
    try {
      const results = await cities(value, controller.signal);
      if (controller.signal.aborted) return;
      if (submit && results.length) choose(results[0]);
      else {
        list(results);
        say(results.length ? "" : "No city found. Check the spelling.");
      }
    } catch {
      if (!controller.signal.aborted)
        say("City search unavailable. Try again when connected.");
    }
  }
  const timer = useRef();
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      pending.current?.abort();
    },
    [],
  );
  function stop() {
    clearTimeout(timer.current);
    clear();
  }
  return (
    <form
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) stop();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        if (items.length) choose(items[Math.max(0, active)]);
        else find(term, true);
      }}
    >
      <input
        type="search"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={!!items.length}
        aria-controls={items.length ? label.split(" ")[0] : undefined}
        aria-activedescendant={
          active >= 0 ? label.split(" ")[0] + active : undefined
        }
        value={term}
        onChange={(e) => {
          stop();
          const value = e.target.value;
          set(value);
          timer.current = setTimeout(() => find(value, false), 350);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") stop();
          if (items.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            focus(
              (active +
                (e.key === "ArrowDown" ? 1 : active < 0 ? 0 : -1) +
                items.length) %
                items.length,
            );
          }
        }}
      />
      <button className="primary">{label.split(" ")[0]}</button>
      {items.length > 0 && (
        <ul role="listbox" aria-label="City results" id={label.split(" ")[0]}>
          {items.map((p, i) => (
            <li
              role="option"
              aria-selected={active === i}
              key={id(p) + i}
              id={label.split(" ")[0] + i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
            >
              {p.name} · {p.region}
            </li>
          ))}
        </ul>
      )}
      <span role="status">{message}</span>
    </form>
  );
}
