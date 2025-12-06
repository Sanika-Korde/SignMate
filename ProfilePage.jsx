import { useEffect, useState } from "react";
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Stack,
} from "@mui/material";
import api from "../api/client";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/auth/me").then(({ data }) => {
      setProfile(data);
      setName(data.name);
      setMobile(data.mobile);
    });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const { data } = await api.put("/users/profile", { name, mobile });
      setProfile(data);
      setMessage("Profile updated");
    } catch (err) {
      setMessage(err.response?.data?.detail || "Failed to update");
    }
  };

  if (!profile) return null;

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Typography variant="h4" gutterBottom>
        Profile
      </Typography>
      <Box component="form" onSubmit={save}>
        <Stack spacing={2}>
          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="Mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
          />
          <TextField label="Email" value={profile.email} disabled />
          <Button type="submit" variant="contained">
            Save
          </Button>
          {message && <Typography>{message}</Typography>}
        </Stack>
      </Box>
    </Container>
  );
}
