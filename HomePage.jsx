import {
  Container,
  Box,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Button,
} from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import React from "react";
import { Link } from "react-router-dom";

const slides = [
  {
    title: "Learn Indian Sign Language",
    description: "Explore a curated dictionary with images and videos.",
    image: "/vite.svg",
    ctaText: "Browse Dictionary",
    ctaHref: "/dictionary",
  },
  {
    title: "Accessible and Easy",
    description: "Clean UI built with Material UI and smooth motion.",
    image: "/vite.svg",
    ctaText: "Get Started",
    ctaHref: "/register",
  },
  // {
  //   title: "AI Sign Detection",
  //   description:
  //     "Test our real-time Indian Sign Language detector powered by machine learning.",
  //   image: "/vite.svg",
  //   ctaText: "Launch Sign Detection",
  //   ctaHref: "/sign-detection",
  // },
];

export default function HomePage() {
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const id = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      4000
    );
    return () => clearInterval(id);
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 2,
          mb: 4,
        }}
      >
        <AnimatePresence initial={false} mode="wait">
          <Box
            key={index}
            component={motion.div}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.5 }}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              p: { xs: 3, md: 6 },
              bgcolor: "background.paper",
            }}
          >
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="h3"
                sx={{ fontSize: { xs: 28, md: 40 } }}
                gutterBottom
              >
                {slides[index].title}
              </Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {slides[index].description}
              </Typography>
              <Button
                variant="contained"
                component={Link}
                to={slides[index].ctaHref}
              >
                {slides[index].ctaText}
              </Button>
            </Box>
            <Box
              sx={{
                display: { xs: "none", md: "block" },
                width: 320,
                height: 200,
              }}
            >
              <img
                src={slides[index].image}
                alt="Slide"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </Box>
          </Box>
        </AnimatePresence>
      </Box>
      <Grid container spacing={{ xs: 2, md: 3 }}>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Credits & Partnerships
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Our sign detection research builds upon datasets curated with
                support from the Indian Sign Language Research and Training
                Centre (ISLRTC).
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                href="https://islrtc.nic.in/"
                target="_blank"
                rel="noopener"
              >
                Visit ISLRTC
              </Button>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                What is SignMate?
              </Typography>
              <Typography variant="body2" color="text.secondary">
                SignMate helps you learn and practice Indian Sign Language with
                a searchable dictionary and learning resources.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Dictionary
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Browse signs by images and reference videos organized by letters
                and categories.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
          >
            <CardContent sx={{ flexGrow: 1 }}>
              <Typography variant="h6" gutterBottom>
                Indian Sign Detection
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Practice live gesture recognition backed by datasets curated
                with support from ISLRTC and refine your signing skills with
                instant feedback.
              </Typography>
            </CardContent>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button
                fullWidth
                variant="contained"
                component={Link}
                to="/sign-detection"
              >
                Try Sign Detection
              </Button>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
