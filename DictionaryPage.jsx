import { useEffect, useState } from "react";
import { Container, Typography, TextField, Box } from "@mui/material";
import api from "../api/client";
import VideoResultsGrid from "../components/VideoResultsGrid";

export default function DictionaryPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      const { data } = await api.get("/dictionary/search", {
        params: { q, kind: "video" },
        signal: controller.signal,
      });
      setResults(data.results || []);
    };
    fetchData().catch(() => {});
    return () => controller.abort();
  }, [q]);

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
        <Typography variant="h4">Dictionary</Typography>
        <TextField
          fullWidth
          placeholder="Quick search: number, alphabet, word or sentence"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </Box>
      <VideoResultsGrid items={results} />
    </Container>
  );
}
