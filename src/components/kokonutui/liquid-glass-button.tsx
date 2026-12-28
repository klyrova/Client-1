"use client";

import {
  Check,
  Download,
  Link2,
  type LucideIcon,
  Mail,
  MessageCircle,
  Share,
} from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/src/lib/utils";

const DONE_MS = 1600;
const BLINK = "#fde68a"; // light gold
const BLINK_TEXT = "#713f12"; // dark gold, readable on the blink

export interface LiquidGlassAction {
  id: string;
  label: string;
  icon: LucideIcon;
  /** What the button says for a moment after this action, like "Copied". */
  done?: string;
}

export interface LiquidGlassButtonProps
  extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  label?: string;
  icon?: LucideIcon;
  actions?: LiquidGlassAction[];
  onSelect?: (id: string) => void;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  menuWidth?: number;
}

const DEFAULT_ACTIONS: LiquidGlassAction[] = [
  { id: "copy", label: "Copy link", done: "Copied", icon: Link2 },
  { id: "email", label: "Email", done: "Sent", icon: Mail },
  { id: "message", label: "Message", done: "Sent", icon: MessageCircle },
  { id: "save", label: "Download", done: "Saved", icon: Download },
];

const ALIGN = {
  start: "left-0",
  center: "left-1/2 -translate-x-1/2",
  end: "right-0",
};

export default function LiquidGlassButton({
  label = "Share",
  icon: Icon = Share,
  actions = DEFAULT_ACTIONS,
  onSelect,
  side = "bottom",
  align = "center",
  menuWidth = 212,
  className,
  ...props
}: LiquidGlassButtonProps) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    rows.current[0]?.focus({ preventScroll: true });
    const handleOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(null), DONE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  const blink = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    trigger.current?.animate(
      [
        { backgroundColor: BLINK, color: BLINK_TEXT, offset: 0 },
        { backgroundColor: BLINK, color: BLINK_TEXT, offset: 0.6 },
      ],
      { duration: 220 }
    );
  };

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  const pick = (action: LiquidGlassAction) => {
    setDone(action.done ?? null);
    close();
    blink();
    onSelect?.(action.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const at = rows.current.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const last = actions.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: at >= last ? 0 : at + 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      rows.current[moves[event.key]]?.focus();
    }
  };

  return (
    <div
      {...props}
      className={cn(
        "relative inline-flex h-12 select-none font-medium text-[15px]",
        open && "z-10",
        className
      )}
      onKeyDown={handleKeyDown}
      ref={root}
    >
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gold px-5 text-navy shadow-[0_10px_24px_rgba(242,169,30,0.24)] outline-none hover:bg-gold-hover focus-visible:bg-gold-hover"
        onClick={() => {
          blink();
          setDone(null);
          setOpen((value) => !value);
        }}
        ref={trigger}
        style={{ outline: "none", WebkitTapHighlightColor: "transparent" }}
        type="button"
      >
        {done ? (
          <Check aria-hidden="true" className="size-[18px]" />
        ) : (
          <Icon aria-hidden="true" className="size-[18px]" />
        )}
        <span aria-live="polite">{done ?? label}</span>
      </button>

      {open && (
        <div
          aria-label={label}
          className={cn(
            "absolute rounded-3xl bg-gold-soft p-1.5 text-navy shadow-lg",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2",
            ALIGN[align]
          )}
          id={menuId}
          role="menu"
          style={{ width: menuWidth }}
        >
          {actions.map((action, i) => (
            <button
              className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-[18px] px-3.5 text-left outline-none hover:bg-gold-soft focus:bg-gold-soft"
              key={action.id}
              onClick={() => pick(action)}
              ref={(element) => {
                rows.current[i] = element;
              }}
              role="menuitem"
              style={{ outline: "none", WebkitTapHighlightColor: "transparent" }}
              tabIndex={-1}
              type="button"
            >
              <action.icon aria-hidden="true" className="size-[18px] shrink-0" />
              <span className="truncate">{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}