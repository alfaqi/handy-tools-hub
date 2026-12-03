import { QrCodeIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function QrCodeDialog({ password }: { password: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-auto min-h-14 w-12"
          disabled={!password}
          aria-label="Show QR code"
          title="Show QR code"
        >
          <QrCodeIcon className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Password QR code</DialogTitle>
          <DialogDescription>
            Anyone who scans or photographs this code can read your password. Some scanner apps
            may save it or search for it online.
          </DialogDescription>
        </DialogHeader>
        {password ? (
          // Always black on white, with a quiet zone, so it scans in both themes.
          <QRCodeSVG
            value={password}
            level="M"
            size={288}
            marginSize={4}
            bgColor="#ffffff"
            fgColor="#000000"
            title="QR code of the generated password"
            className="mx-auto h-auto w-full max-w-72 rounded-md"
          />
        ) : (
          <p className="text-sm text-muted-foreground">No password to encode.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
