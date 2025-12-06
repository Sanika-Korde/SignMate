import { useEffect, useRef, useState, useCallback } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  CircularProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import apiClient from "../api/client";

function TabPanel({ value, currentValue, children }) {
  if (value !== currentValue) return null;
  return (
    <Box role="tabpanel" sx={{ pt: 3 }} aria-hidden={value !== currentValue}>
      {children}
    </Box>
  );
}

export default function SignDetectionPage() {
  const [tab, setTab] = useState("camera");
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState("");
  const [detectionResult, setDetectionResult] = useState(null);
  const [lastDetectionMode, setLastDetectionMode] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const stopStream = useCallback(() => {
    setCameraError("");
    setStream((prev) => {
      if (prev) {
        prev.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          "Camera access is not supported on this device/browser."
        );
        return;
      }

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        setCameraError("");
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (error) {
        setCameraError(
          error?.message ||
            "Unable to access the camera. Please check permissions."
        );
      }
    };

    if (tab === "camera") {
      startCamera();
    } else {
      stopStream();
    }

    return () => {
      cancelled = true;
    };
  }, [tab, stopStream]);

  useEffect(() => {
    if (tab !== "camera" || !stream) return;

    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
    }

    return () => {
      stopStream();
    };
  }, [stream, tab, stopStream]);

  const handleTabChange = (_event, value) => {
    setTab(value);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setSelectedFile(file || null);
    if (file) {
      detectFromUpload(file);
      event.target.value = "";
    } else {
      setDetectionError("");
      setDetectionResult(null);
      setLastDetectionMode(null);
    }
  };

  useEffect(() => {
    setDetectionError("");
    setDetectionResult(null);
    setLastDetectionMode(null);
  }, [tab]);

  const handleExtractSign = useCallback(async () => {
    if (!videoRef.current) {
      setDetectionError("Camera feed is not ready yet.");
      return;
    }

    const videoElement = videoRef.current;
    const width = videoElement.videoWidth;
    const height = videoElement.videoHeight;

    if (!width || !height) {
      setDetectionError(
        "Camera feed is still initializing. Please try again in a moment."
      );
      return;
    }

    const canvas = canvasRef.current || document.createElement("canvas");
    if (!canvasRef.current) {
      canvasRef.current = canvas;
    }
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      setDetectionError("Unable to read the camera frame.");
      return;
    }

    context.drawImage(videoElement, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const [, base64] = dataUrl.split(",");
    if (!base64) {
      setDetectionError("Failed to capture the frame from the camera.");
      return;
    }

    setLastDetectionMode("camera");
    setDetectionResult(null);
    setIsDetecting(true);
    setDetectionError("");

    try {
      const activeTrack = stream?.getVideoTracks?.()[0];
      const { data } = await apiClient.post("/detection/camera", {
        image_base64: base64,
        capture_device: activeTrack?.label,
        captured_at: new Date().toISOString(),
      });
      setDetectionResult(data);
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        "Unable to extract the sign. Please adjust your hand and try again.";
      setDetectionError(message);
      setDetectionResult(null);
    } finally {
      setIsDetecting(false);
    }
  }, [stream]);

  const detectFromUpload = useCallback(async (file) => {
    if (!file) return;

    setLastDetectionMode("upload");
    setDetectionResult(null);
    setIsDetecting(true);
    setDetectionError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const { data } = await apiClient.post("/detection/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDetectionResult(data);
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        "Unable to detect the sign from the uploaded image. Please try another file.";
      setDetectionError(message);
      setDetectionResult(null);
    } finally {
      setIsDetecting(false);
    }
  }, []);

  const renderDetectionFeedback = (mode) => {
    if (lastDetectionMode !== mode) return null;

    const confidencePercent =
      typeof detectionResult?.confidence === "number"
        ? (detectionResult.confidence * 100).toFixed(1)
        : null;

    return (
      <>
        {detectionError && <Alert severity="error">{detectionError}</Alert>}
        {detectionResult && (
          <>
            <Alert
              severity={
                detectionResult.status === "ok"
                  ? "success"
                  : detectionResult.status === "low-confidence"
                  ? "warning"
                  : "info"
              }
            >
              {detectionResult.status === "ok" && detectionResult.prediction ? (
                <>
                  Output: &quot;{detectionResult.prediction}&quot;
                  {confidencePercent
                    ? ` (${confidencePercent}% confidence)`
                    : ""}
                </>
              ) : detectionResult.status === "low-confidence" ? (
                <>
                  Low confidence
                  {confidencePercent ? ` (${confidencePercent}%)` : ""}. Please
                  reposition your hand and try again.
                </>
              ) : (
                <>
                  {detectionResult.detail ||
                    "No matching sign found. Please try another image."}
                </>
              )}
            </Alert>
            {detectionResult.preprocessing?.preview_image_base64 && (
              <Stack spacing={1}>
                <Typography variant="subtitle2">Preprocessed Frame</Typography>
                <Box
                  component="img"
                  src={`data:image/png;base64,${detectionResult.preprocessing.preview_image_base64}`}
                  alt="Preprocessed sign frame"
                  sx={{
                    width: 190,
                    borderRadius: 1,
                    border: "1px solid",
                    borderColor: "divider",
                    boxShadow: 1,
                  }}
                />
              </Stack>
            )}
          </>
        )}
      </>
    );
  };

  return (
    <Container maxWidth="md" sx={{ py: { xs: 2, md: 4 } }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Sign Detection
      </Typography>

      <Tabs
        value={tab}
        onChange={handleTabChange}
        aria-label="Sign detection input modes"
      >
        <Tab label="Camera" value="camera" />
        <Tab label="Upload" value="upload" />
        {/* <Tab label="AI Model" value="ai-model" /> */}
      </Tabs>

      <TabPanel value="camera" currentValue={tab}>
        <Stack spacing={2}>
          {cameraError && <Alert severity="error">{cameraError}</Alert>}
          {!cameraError && renderDetectionFeedback("camera")}
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            sx={{
              width: "100%",
              borderRadius: 2,
              backgroundColor: "grey.900",
              aspectRatio: "16 / 9",
              objectFit: "cover",
            }}
          />
          <Typography variant="body2" color="text.secondary">
            The live camera feed is used to capture your signs in real time.
          </Typography>
          <Button
            variant="contained"
            onClick={handleExtractSign}
            disabled={!stream || isDetecting}
            startIcon={
              isDetecting ? (
                <CircularProgress color="inherit" size={18} />
              ) : null
            }
            sx={{ alignSelf: "flex-start" }}
            aria-busy={isDetecting ? "true" : "false"}
          >
            {isDetecting ? "Processing..." : "Extract Sign"}
          </Button>
        </Stack>
      </TabPanel>

      <TabPanel value="upload" currentValue={tab}>
        <Stack spacing={2} alignItems="flex-start">
          <Button
            variant="contained"
            startIcon={
              isDetecting && lastDetectionMode === "upload" ? (
                <CircularProgress color="inherit" size={18} />
              ) : (
                <CloudUploadIcon />
              )
            }
            component="label"
            disabled={isDetecting && lastDetectionMode === "upload"}
          >
            Choose File
            <input
              hidden
              type="file"
              accept="video/*,image/*"
              onChange={handleFileChange}
            />
          </Button>
          {selectedFile ? (
            <Typography variant="body2">
              {/* Selected: <strong>{selectedFile.name}</strong> */}
            </Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Upload a {/* short video or */}
              image showing the sign you want to detect.
            </Typography>
          )}
          {isDetecting && lastDetectionMode === "upload" && (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={18} />
              <Typography variant="body2" color="text.secondary">
                Processing upload...
              </Typography>
            </Stack>
          )}
          {renderDetectionFeedback("upload")}
        </Stack>
      </TabPanel>

      {/* <TabPanel value="ai-model" currentValue={tab}>
        <Stack spacing={2}>
          <Typography>
            Paste or review the sign detection output generated by the AI model.
          </Typography>
          <TextField
            label="AI Model Output"
            placeholder="Detected sign meaning will appear here."
            multiline
            minRows={4}
            fullWidth
          />
          <Typography variant="body2" color="text.secondary">
            This tab will show insights and confidence scores once the AI model
            is integrated.
          </Typography>
        </Stack>
      </TabPanel> */}
    </Container>
  );
}
