"use client";

import "@scalar/api-reference-react/style.css";

import { ApiReferenceReact } from "@scalar/api-reference-react";

export default function ApiDocsPage() {
  return (
    <ApiReferenceReact
      configuration={{
        sources: [
          {
            url: "/openapi.json",
            title: "Priorize API",
          },
          {
            url: "/api/auth-schema", // nossa rota intermediária
            title: "Autenticação",
          },
        ],
        theme: "default",
      }}
    />
  );
}
