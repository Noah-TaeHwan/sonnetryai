import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react"

import { cn } from "~/lib/utils"
import { DropdownMenuTrigger as OriginalDropdownMenuTrigger } from "./dropdown-menu"

// Enhanced DropdownMenu with hover intent
function DropdownMenuEnhanced({
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const [open, setOpen] = React.useState(false)
  const closeTimeoutRef = React.useRef<NodeJS.Timeout | null>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    clearCloseTimeout()
    setOpen(newOpen)
  }

  const handleMouseLeave = () => {
    // Add a 150ms delay before closing to prevent accidental closes
    closeTimeoutRef.current = setTimeout(() => {
      setOpen(false)
    }, 150)
  }

  const handleMouseEnter = () => {
    clearCloseTimeout()
  }

  React.useEffect(() => {
    return () => clearCloseTimeout()
  }, [])

  return (
    <DropdownMenuPrimitive.Root 
      open={open} 
      onOpenChange={handleOpenChange}
      data-slot="dropdown-menu" 
      {...props}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          if (child.type === OriginalDropdownMenuTrigger || child.type === DropdownMenuTriggerEnhanced) {
            return React.cloneElement(child as any, {
              ref: triggerRef,
              onMouseEnter: handleMouseEnter,
              onMouseLeave: handleMouseLeave,
            })
          }
          if (child.type === DropdownMenuContentEnhanced) {
            return React.cloneElement(child as any, {
              ref: contentRef,
              onMouseEnter: handleMouseEnter,
              onMouseLeave: handleMouseLeave,
            })
          }
        }
        return child
      })}
    </DropdownMenuPrimitive.Root>
  )
}

function DropdownMenuTriggerEnhanced(
  props: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>
) {
  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      {...props}
    />
  )
}

function DropdownMenuContentEnhanced({
  className,
  sideOffset = 4,
  onMouseEnter,
  onMouseLeave,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  onMouseEnter?: () => void
  onMouseLeave?: () => void
}) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[8rem] origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md",
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

// Re-export all other components from the original dropdown-menu
export {
  DropdownMenuEnhanced,
  DropdownMenuTriggerEnhanced,
  DropdownMenuContentEnhanced,
}

// Re-export original components for compatibility
export {
  DropdownMenuPortal,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "./dropdown-menu"