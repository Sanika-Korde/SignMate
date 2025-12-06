import { useEffect, useState, useMemo } from "react";
import {
  Container,
  Tabs,
  Tab,
  Typography,
  Box,
  TextField,
} from "@mui/material";
import api from "../api/client";
import VideoResultsGrid from "../components/VideoResultsGrid";

const CATEGORY_TABS = ["Numbers", "Alphabets", "Words", "Sentences"];

export default function LessonPage() {
  const [tabIndex, setTabIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const activeCategory = useMemo(() => CATEGORY_TABS[tabIndex], [tabIndex]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const { data } = await api.get("/dictionary/search", {
        params: { q: query, category: activeCategory, kind: "video" },
        signal: controller.signal,
      });
      setResults(data.results || []);
    };
    load().catch(() => {});
    return () => controller.abort();
  }, [activeCategory, query]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: { xs: 2, md: 3 },
          mb: { xs: 3, md: 4 },
        }}
      >
        <Typography variant="h4">Lesson</Typography>
        <Tabs
          value={tabIndex}
          onChange={(e, v) => setTabIndex(v)}
          variant="fullWidth"
          sx={{
            width: "100%",
            alignSelf: "stretch",
            "& .MuiTab-root": {
              textTransform: "none",
              fontWeight: 500,
            },
          }}
        >
          {CATEGORY_TABS.map((label) => (
            <Tab key={label} label={label} />
          ))}
        </Tabs>
        <TextField
          fullWidth
          placeholder={`Search within ${activeCategory}`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Box>

      <VideoResultsGrid items={results} />
    </Container>
  );
}
