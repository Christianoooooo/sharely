import * as React from "react"
import { useTranslation } from "react-i18next"
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight, faEllipsis } from '@fortawesome/free-solid-svg-icons'

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

function Pagination({ className, ...props }) {
  const { t } = useTranslation()
  return (
    <nav
      role="navigation"
      aria-label={t("common.pagination")}
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({ className, ...props }) {
  return (
    <ul
      className={cn("flex flex-row items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ className, ...props }) {
  return <li className={cn("", className)} {...props} />
}

function PaginationLink({ className, isActive, disabled, size = "icon", ...props }) {
  return (
    <a
      aria-current={isActive ? "page" : undefined}
      aria-disabled={disabled || undefined}
      className={cn(
        buttonVariants({
          variant: isActive ? "default" : "outline",
          size,
        }),
        disabled && "pointer-events-none opacity-50",
        "cursor-pointer select-none",
        className
      )}
      {...props}
    />
  )
}

function PaginationPrevious({ className, text, ...props }) {
  const { t } = useTranslation()
  return (
    <PaginationLink
      aria-label={t("common.previousPage")}
      size="default"
      className={cn("gap-1 pl-2.5", className)}
      {...props}
    >
      <FontAwesomeIcon icon={faChevronLeft} />
      <span className="hidden sm:block">{text ?? t("common.previous")}</span>
    </PaginationLink>
  )
}

function PaginationNext({ className, text, ...props }) {
  const { t } = useTranslation()
  return (
    <PaginationLink
      aria-label={t("common.nextPage")}
      size="default"
      className={cn("gap-1 pr-2.5", className)}
      {...props}
    >
      <span className="hidden sm:block">{text ?? t("common.next")}</span>
      <FontAwesomeIcon icon={faChevronRight} />
    </PaginationLink>
  )
}

function PaginationEllipsis({ className, ...props }) {
  const { t } = useTranslation()
  return (
    <span
      aria-hidden
      className={cn("flex h-9 w-9 items-center justify-center text-muted-foreground", className)}
      {...props}
    >
      <FontAwesomeIcon icon={faEllipsis} className="h-4 w-4" />
      <span className="sr-only">{t("common.morePages")}</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
