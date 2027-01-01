import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export function Dropdown({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: string[];
  onChange: (option: string) => void;
  label: string;
}) {
  const id = useId(),
    trigger = useRef<HTMLButtonElement>(null),
    list = useRef<HTMLDivElement>(null);
  const [open, show] = useState(false),
    [active, highlight] = useState(0);
  const search = useRef({ text: "", time: 0 });
  const selected = Math.max(0, options.indexOf(value));
  function toggle() {
    highlight(selected);
    show(!open);
  }
  function choose(i: number) {
    show(false);
    trigger.current?.focus({ preventScroll: true });
    if (options[i] !== value) onChange(options[i]);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!,
      menu = list.current!;

    const dialog = button.closest<HTMLElement>('[role="dialog"]');
    const boundary =
      dialog?.querySelector<HTMLElement>(".dialog-content") ??
      button.closest<HTMLElement>("section,aside,main");
    function position() {
      const rect = button.getBoundingClientRect();
      const bounds = boundary?.getBoundingClientRect();
      const origin = dialog?.getBoundingClientRect();
      const x = origin ? origin.left + dialog!.clientLeft : 0;
      const y = origin ? origin.top + dialog!.clientTop : 0;
      const inset = dialog ? 10 : 8;
      const left = Math.max(0, bounds?.left ?? 0) + inset;
      const right =
        Math.min(innerWidth, bounds?.right ?? innerWidth) -
        inset -
        (dialog ? 8 : 0);
      // The horizontal navigation strip on phones is only one control tall.
      const strip =
        boundary?.tagName === "ASIDE" && (bounds?.height ?? 0) < 120;
      const top = strip ? 8 : Math.max(0, bounds?.top ?? 0) + inset;
      const bottom = strip
        ? innerHeight - 8
        : Math.min(innerHeight, bounds?.bottom ?? innerHeight) - inset;
      if (
        rect.bottom <= top ||
        rect.top >= bottom ||
        rect.right <= left ||
        rect.left >= right
      ) {
        show(false);
        return;
      }
      const width = Math.min(
        right - left,
        dialog ? rect.width : Math.max(rect.width, 168),
      );
      menu.style.width = width + "px";
      const below = bottom - rect.bottom - 6,
        above = rect.top - top - 6;
      const desired = Math.min(264, menu.scrollHeight + 2);
      const flip = below < desired && above > below;
      const height = Math.min(desired, Math.max(0, flip ? above : below));
      Object.assign(menu.style, {
        position: dialog ? "absolute" : "fixed",
        left: Math.max(left, Math.min(rect.left, right - width)) - x + "px",
        maxHeight: height + "px",
        top: (flip ? rect.top - 6 - height : rect.bottom + 6) - y + "px",
      });
    }
    function dismiss(e: Event) {
      if (
        !menu.contains(e.target as Node) &&
        !button.contains(e.target as Node)
      )
        show(false);
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(button);
    if (boundary) observer.observe(boundary);
    window.addEventListener("resize", position);
    document.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", dismiss, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", dismiss, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  function keydown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Tab") {
      show(false);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let next = open ? active : selected;
    switch (e.key) {
      case "Escape":
        if (!open) return;
        show(false);
        break;
      case "Enter":
      case " ":
        open ? choose(active) : toggle();
        break;
      default:
        if (e.key === "ArrowDown")
          next = Math.min(options.length - 1, next + 1);
        else if (e.key === "ArrowUp") next = Math.max(0, next - 1);
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = options.length - 1;
        else if (e.key.length === 1) {
          const now = Date.now(),
            text =
              (now - search.current.time < 600 ? search.current.text : "") +
              e.key.toLowerCase();
          search.current = { text, time: now };
          const match = options.findIndex((o) =>
            o.toLowerCase().startsWith(text),
          );
          if (match >= 0) next = match;
        } else return;
        highlight(next);
        show(true);
    }
    e.preventDefault();
    e.stopPropagation();
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="picker"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="listbox"
        aria-activedescendant={open ? id + "-" + active : undefined}
        onKeyDown={keydown}
        onClick={toggle}
        onBlur={() => show(false)}
      >
        <span>{value}</span>
        <ChevronDown aria-hidden />
      </button>
      {open &&
        createPortal(
          <div
            ref={list}
            id={id}
            className="choices"
            role="listbox"
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
          >
            {options.map((o, i) => (
              <div
                key={o}
                id={id + "-" + i}
                role="option"
                aria-selected={o === value}
                data-active={active === i}
                onPointerMove={() => highlight(i)}
                onClick={() => choose(i)}
              >
                {o}
                {o === value && <Check aria-hidden />}
              </div>
            ))}
          </div>,
          trigger.current?.closest('[role="dialog"]') ?? document.body,
        )}
    </>
  );
}
