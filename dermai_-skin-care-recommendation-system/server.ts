import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const adminApp = admin.initializeApp();

// Explicitly use the database ID from config
const dbId = "ai-studio-0ce0dc8c-5542-4c1f-8a11-fc0224ce4905";
const dbAdmin = getFirestore(adminApp, dbId);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Health Check
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      message: "DermAI Backend is active",
      databaseId: dbId
    });
  });

  // Secure Delete Route
  app.post("/api/analysis/delete", async (req, res) => {
    const { id, userId } = req.body;
    console.log(`[Backend] Delete attempt - Record: ${id}, User: ${userId}`);

    if (!id || !userId) {
      return res.status(400).json({ error: "Missing ID or User ID" });
    }

    try {
      const docRef = dbAdmin.collection("analysis").doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: `Record ${id} not found.` });
      }

      const data = doc.data();
      if (data?.userId !== userId) {
        return res.status(403).json({ error: "Access denied: Record does not belong to you." });
      }

      await docRef.delete();
      
      return res.json({ 
        success: true, 
        message: "Record successfully deleted from database" 
      });
    } catch (error: any) {
      console.error("[Backend] Delete error:", error);
      return res.status(500).json({ 
        error: "Database error", 
        details: error?.message || "Unknown error"
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
