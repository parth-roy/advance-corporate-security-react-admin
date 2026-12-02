import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw, SwitchCamera } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CameraCaptureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (file: File) => Promise<void> | void;
  title?: string;
}

export function CameraCaptureDialog({
  open,
  onOpenChange,
  onCapture,
  title = "Capture Live Color Photo",
}: CameraCaptureDialogProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [cameraError, setCameraError] = useState("");
  const [starting, setStarting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "user" | "environment") => {
      stopStream();
      setCameraError("");
      setStarting(true);

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setCameraError("Camera API is not supported in this browser/device.");
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? `Unable to access camera (${err.message}). Please allow camera permission or use Upload.`
            : "Unable to access camera. Please allow permission or use Upload."
        );
      } finally {
        setStarting(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (open && !snapshotUrl) {
      void startCamera(facingMode);
    }
    if (!open) {
      stopStream();
      setSnapshotUrl(null);
      setCapturedFile(null);
      setCameraError("");
    }
    return () => {
      if (!open) stopStream();
    };
  }, [open, facingMode, snapshotUrl, startCamera, stopStream]);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const handleTakePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setSnapshotUrl(dataUrl);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const ts = new Date().toISOString().replace(/[:.]/g, "-");
          setCapturedFile(new File([blob], `live-color-photo-${ts}.jpg`, { type: "image/jpeg" }));
        }
      },
      "image/jpeg",
      0.92
    );
    stopStream();
  };

  const handleConfirmUpload = async () => {
    if (!capturedFile) return;
    setUploading(true);
    try {
      await onCapture(capturedFile);
      onOpenChange(false);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="size-4 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>
            Take a live selfie or passport photo directly using your laptop webcam or phone camera.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border bg-black flex items-center justify-center">
            {cameraError ? (
              <div className="p-4 text-center text-xs text-red-300">{cameraError}</div>
            ) : snapshotUrl ? (
              <img src={snapshotUrl} alt="Captured photo preview" className="size-full object-contain" />
            ) : (
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="size-full object-cover"
              />
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!snapshotUrl ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFacingMode((m) => (m === "user" ? "environment" : "user"))}
                  className="gap-1.5"
                >
                  <SwitchCamera className="size-3.5" />
                  Switch Camera
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={starting || Boolean(cameraError)}
                  onClick={handleTakePhoto}
                  className="gap-1.5"
                >
                  <Camera className="size-3.5" />
                  {starting ? "Starting Camera..." : "Capture Photo"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSnapshotUrl(null);
                    setCapturedFile(null);
                  }}
                  className="gap-1.5"
                >
                  <RefreshCw className="size-3.5" />
                  Retake
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={uploading || !capturedFile}
                  onClick={() => void handleConfirmUpload()}
                  className="gap-1.5"
                >
                  <Check className="size-3.5" />
                  {uploading ? "Uploading Photo..." : "Use & Upload Photo"}
                </Button>
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
