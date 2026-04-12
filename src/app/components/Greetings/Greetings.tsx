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
      <div className={styles.userChip} aria-label={nome ? `Olá, ${nome}` : "Olá"}>
        {primeiro ? `Olá, ${primeiro}` : "Olá"}
      </div>
      
      <p className={styles.greetingSubtitle} style={{ margin: 0 }}>
        Aqui está sua agenda
      </p>

      <div className={styles.underline} aria-hidden />
    </div>
  );
}