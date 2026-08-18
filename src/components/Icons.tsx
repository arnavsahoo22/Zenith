import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { children?: ReactNode }

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export const ArrowRightIcon = (props: IconProps) => (
  <Icon {...props}><path d="M5 12h14M14 7l5 5-5 5" /></Icon>
)

export const CheckIcon = (props: IconProps) => (
  <Icon {...props}><path d="m6.5 12.5 3.4 3.4 7.8-8" /></Icon>
)

export const ChevronRightIcon = (props: IconProps) => (
  <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>
)

export const CloseIcon = (props: IconProps) => (
  <Icon {...props}><path d="M6 6l12 12M18 6 6 18" /></Icon>
)

export const DownloadIcon = (props: IconProps) => (
  <Icon {...props}><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 20h14" /></Icon>
)

export const EditIcon = (props: IconProps) => (
  <Icon {...props}><path d="m4 16-.7 4.7L8 20l11-11-4-4L4 16Z" /><path d="m13.8 6.2 4 4" /></Icon>
)

export const PlusIcon = (props: IconProps) => (
  <Icon {...props}><path d="M12 5v14M5 12h14" /></Icon>
)

export const TrashIcon = (props: IconProps) => (
  <Icon {...props}><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></Icon>
)

export const UploadIcon = (props: IconProps) => (
  <Icon {...props}><path d="M12 16V4m0 0 4 4m-4-4L8 8M5 20h14" /></Icon>
)

export const CalendarIcon = (props: IconProps) => (
  <Icon {...props}><path d="M5 5h14v15H5zM8 3v4m8-4v4M5 10h14" /></Icon>
)

export const SignalIcon = (props: IconProps) => (
  <Icon {...props}><path d="M4.5 16.5a10.6 10.6 0 0 1 15 0M7.5 13.5a6.4 6.4 0 0 1 9 0m-6 3a2.1 2.1 0 0 1 3 0M12 20h.01" /></Icon>
)
