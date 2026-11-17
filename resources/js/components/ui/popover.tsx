import { Slot } from "@radix-ui/react-slot"
import * as React from "react"
import { createPortal } from "react-dom"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

type PopoverContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  triggerRef: React.RefObject<HTMLElement | null>
  contentId: string
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null)

// Gives children access to the popover state.
function usePopover(): PopoverContextValue {
  const context = React.useContext(PopoverContext)

  if (!context) {
    throw new Error("Popover parts must be used inside <Popover>.")
  }

  return context
}

// Small accessible popover, controlled or uncontrolled.
function Popover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const open = openProp ?? uncontrolledOpen
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const contentId = React.useId()

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) {
        setUncontrolledOpen(next)
      }

      onOpenChange?.(next)
    },
    [openProp, onOpenChange]
  )

  const value = React.useMemo(
    () => ({ open, setOpen, triggerRef, contentId }),
    [open, setOpen, contentId]
  )

  return <PopoverContext.Provider value={value}>{children}</PopoverContext.Provider>
}

// The element that opens and closes the popover.
function PopoverTrigger({
  asChild = false,
  onClick,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { open, setOpen, triggerRef, contentId } = usePopover()
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      ref={triggerRef as React.Ref<HTMLButtonElement>}
      type={asChild ? undefined : "button"}
      data-slot="popover-trigger"
      data-state={open ? "open" : "closed"}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? contentId : undefined}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event)

        if (!event.defaultPrevented) {
          setOpen(!open)
        }
      }}
      {...props}
    />
  )
}

type Placement = { top: number; left: number; side: "top" | "bottom" }

const VIEWPORT_MARGIN = 8

// Finds a place under the trigger, or above it when there is no room below.
function computePlacement(
  trigger: DOMRect,
  content: DOMRect,
  align: "start" | "center" | "end",
  sideOffset: number
): Placement {
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = window.innerHeight
  const roomBelow = viewportHeight - trigger.bottom - sideOffset - VIEWPORT_MARGIN
  const roomAbove = trigger.top - sideOffset - VIEWPORT_MARGIN
  const side = content.height > roomBelow && roomAbove > roomBelow ? "top" : "bottom"

  const top =
    side === "bottom"
      ? trigger.bottom + sideOffset
      : trigger.top - sideOffset - content.height

  let left = trigger.left

  if (align === "center") {
    left = trigger.left + trigger.width / 2 - content.width / 2
  } else if (align === "end") {
    left = trigger.right - content.width
  }

  const maxLeft = viewportWidth - content.width - VIEWPORT_MARGIN
  left = Math.max(VIEWPORT_MARGIN, Math.min(left, maxLeft))

  return { top: Math.max(VIEWPORT_MARGIN, top), left, side }
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// The floating panel. Under md it can open as a bottom sheet.
function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  sheetOnMobile = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "center" | "end"
  sideOffset?: number
  sheetOnMobile?: boolean
}) {
  const { open, setOpen, triggerRef, contentId } = usePopover()
  const isMobile = useIsMobile()
  const asSheet = sheetOnMobile && isMobile
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const [placement, setPlacement] = React.useState<Placement | null>(null)

  const updatePlacement = React.useCallback(() => {
    const trigger = triggerRef.current
    const content = contentRef.current

    if (!trigger || !content || asSheet) {
      return
    }

    setPlacement(
      computePlacement(
        trigger.getBoundingClientRect(),
        content.getBoundingClientRect(),
        align,
        sideOffset
      )
    )
  }, [triggerRef, align, sideOffset, asSheet])

  React.useLayoutEffect(() => {
    if (!open) {
      setPlacement(null)

      return
    }

    updatePlacement()
    window.addEventListener("resize", updatePlacement)
    window.addEventListener("scroll", updatePlacement, true)

    return () => {
      window.removeEventListener("resize", updatePlacement)
      window.removeEventListener("scroll", updatePlacement, true)
    }
  }, [open, updatePlacement])

  React.useEffect(() => {
    if (!open) {
      return
    }

    const trigger = triggerRef.current
    const target =
      contentRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      contentRef.current?.querySelector<HTMLElement>(FOCUSABLE) ??
      contentRef.current

    target?.focus({ preventScroll: true })

    const onPointerDown = (event: PointerEvent) => {
      const node = event.target as Node

      if (contentRef.current?.contains(node) || trigger?.contains(node)) {
        return
      }

      setOpen(false)
    }

    document.addEventListener("pointerdown", onPointerDown)

    return () => {
      document.removeEventListener("pointerdown", onPointerDown)

      if (trigger && document.activeElement !== trigger) {
        const active = document.activeElement

        if (!active || active === document.body || contentRef.current?.contains(active)) {
          trigger.focus({ preventScroll: true })
        }
      }
    }
  }, [open, setOpen, triggerRef])

  // Closes on Escape and keeps Tab inside the panel.
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    props.onKeyDown?.(event)

    if (event.defaultPrevented) {
      return
    }

    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)

      return
    }

    if (event.key !== "Tab" || !contentRef.current) {
      return
    }

    const focusable = Array.from(
      contentRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
    )

    if (focusable.length === 0) {
      return
    }

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!open || typeof document === "undefined") {
    return null
  }

  const panel = (
    <div
      ref={contentRef}
      id={contentId}
      role="dialog"
      tabIndex={-1}
      data-slot="popover-content"
      data-state="open"
      data-side={asSheet ? "sheet" : (placement?.side ?? "bottom")}
      {...props}
      onKeyDown={onKeyDown}
      style={
        asSheet
          ? props.style
          : {
              ...props.style,
              top: placement?.top ?? 0,
              left: placement?.left ?? 0,
              opacity: placement ? undefined : 0,
            }
      }
      className={cn(
        "bg-popover text-popover-foreground z-50 outline-none",
        asSheet
          ? "fixed inset-x-0 bottom-0 transition-none max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)] shadow-lg animate-in fade-in-0 motion-safe:slide-in-from-bottom-8 duration-200 ease-out"
          : "fixed rounded-lg border shadow-md transition-none animate-in fade-in-0 motion-safe:data-[side=bottom]:slide-in-from-top-1 motion-safe:data-[side=top]:slide-in-from-bottom-1 duration-[120ms] ease-out data-[side=bottom]:origin-top data-[side=top]:origin-bottom",
        className
      )}
    >
      {children}
    </div>
  )

  return createPortal(
    asSheet ? (
      <>
        <div
          aria-hidden="true"
          data-slot="popover-backdrop"
          className="fixed inset-0 z-50 bg-black/40 animate-in fade-in-0 duration-200"
        />
        {panel}
      </>
    ) : (
      panel
    ),
    document.body
  )
}

export { Popover, PopoverTrigger, PopoverContent, usePopover }
