import React from "react";
import styles from "./Greetings.module.scss";

type Props = {
  nome?: string | null;
};

function firstName(nome?: string | null) {
  if (!nome) return null;
  return nome.trim().split(/\s+/)[0] || null;
}

export default function Greeting({ nome }: Props) {
  const primeiro = firstName(nome);

  return (
    <div className={styles.greetingWrap}>     
      <h1 className={styles.pageTitle} aria-label={nome ? `Olá, ${nome}` : "Olá"}>
        {primeiro ? `Olá, ${primeiro}` : "Olá"}
      </h1>
      
      <p className={styles.greetingSubtitle} style={{ margin: 0 }}>
        Aqui está sua agenda
      </p>

      <div className={styles.underline} aria-hidden />
    </div>
  );
}