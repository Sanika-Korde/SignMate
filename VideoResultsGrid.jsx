import { Card, CardContent, Typography, Box } from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";

const cardMotionProps = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.25 },
};

const gridSx = (theme) => ({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: theme.spacing(3),
  alignItems: "stretch",
  [theme.breakpoints.down("lg")]: {
    gap: theme.spacing(2.5),
  },
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: theme.spacing(2),
  },
  [theme.breakpoints.down("sm")]: {
    gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  },
});

const cardSx = {
  display: "flex",
  flexDirection: "column",
  height: "100%",
  width: "100%",
  overflow: "hidden",
};

const videoWrapperSx = {
  position: "relative",
  width: "100%",
  pt: "56.25%",
  backgroundColor: "black",
};

const videoSx = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

const cardContentSx = {
  flexGrow: 1,
  width: "100%",
};

export default function VideoResultsGrid({ items = [] }) {
  return (
    <Box sx={gridSx}>
      <AnimatePresence>
        {items.map((item, idx) => (
          <Box
            key={`${item.file_path}-${idx}`}
            component={motion.div}
            layout
            sx={{ display: "flex", width: "100%" }}
            {...cardMotionProps}
          >
            <Card sx={cardSx}>
              <Box sx={videoWrapperSx}>
                <Box
                  component="video"
                  controls
                  src={encodeURI(`/dataset/${item.file_path}`)}
                  sx={videoSx}
                />
              </Box>
              <CardContent sx={cardContentSx}>
                <Typography variant="subtitle1" noWrap>
                  {item.word}
                </Typography>
                {/* {item.category && (
                  <Typography variant="caption" color="text.secondary">
                    {item.category}
                  </Typography>
                )} */}
              </CardContent>
            </Card>
          </Box>
        ))}
      </AnimatePresence>
    </Box>
  );
}
