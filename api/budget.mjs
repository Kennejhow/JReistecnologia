// Persistent local ledger. Amounts in millionths of a real; no conversations are stored.
import { DatabaseSync } from "node:sqlite";
import { DAILY_CAP_BRL } from "./public-demo.mjs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

export const APP_CAP_BRL = 18; // R$2 below the user's approved R$20 ceiling.
const INPUT_MICRO = 1.10; // conservative vs Luna R$0.77 / million (cache write R$0.96)
const OUTPUT_MICRO = 4.50; // conservative vs Luna R$3.83 / million
export function costMicros(input,output) {
  if(!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input<0||output<0)throw Error("invalid_usage");
  return Math.ceil(input*INPUT_MICRO+output*OUTPUT_MICRO);
}
function monthInBrazil(date=new Date()){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit"}).formatToParts(date);
  return parts.find(x=>x.type==="year").value+"-"+parts.find(x=>x.type==="month").value;
}
function dayInBrazil(date){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  return ["year","month","day"].map(type=>parts.find(x=>x.type===type).value).join("-");
}
export function openBudget(path=fileURLToPath(new URL("./.budget.sqlite",import.meta.url)),capBRL=APP_CAP_BRL) {
  if(!Number.isFinite(capBRL)||capBRL<=0||capBRL>APP_CAP_BRL)throw Error("invalid_budget");
  const cap=Math.floor(capBRL*1_000_000), db=new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS ai_budget(id TEXT PRIMARY KEY, month TEXT NOT NULL, micros INTEGER NOT NULL, status TEXT NOT NULL);");
  // Existing ledger rows remain intact; public day is null for private usage.
  if(!db.prepare("PRAGMA table_info(ai_budget)").all().some(col=>col.name==="public_day")) db.exec("ALTER TABLE ai_budget ADD COLUMN public_day TEXT");
  const daily=db.prepare("SELECT COALESCE(SUM(micros),0) AS total FROM ai_budget WHERE public_day=?");
  const total=db.prepare("SELECT COALESCE(SUM(micros),0) AS total FROM ai_budget WHERE month=?");
  const put=db.prepare("INSERT INTO ai_budget(id,month,micros,status,public_day) VALUES (?,?,?,'reserved',?)");
  const settle=db.prepare("UPDATE ai_budget SET micros=?, status='settled' WHERE id=? AND status='reserved'");
  return {
    reserve(inputBound,outputBound,date=new Date(),publicRequest=false){
      const month=monthInBrazil(date), publicDay=publicRequest?dayInBrazil(date):null, amount=costMicros(inputBound,outputBound);
      if(amount<=0||amount>cap)return null;
      db.exec("BEGIN IMMEDIATE");
      try {
        if(Number(total.get(month).total)+amount>cap){db.exec("ROLLBACK");return null;}
        if(publicDay && Number(daily.get(publicDay).total)+amount>DAILY_CAP_BRL*1_000_000){db.exec("ROLLBACK");return null;}
        const id=randomUUID();
        put.run(id,month,amount,publicDay);db.exec("COMMIT");return {id,amount,month};
      }catch(error){db.exec("ROLLBACK");throw error;}
    },
    // A timeout, missing usage or invalid response retains maximum reservation.
    settle(reservation,usage) {
      if(!reservation||!usage)return false;
      let amount;
      try {amount=costMicros(usage.input_tokens,usage.output_tokens);}catch{return false;}
      if(amount===0||amount>reservation.amount)return false;
      const result=settle.run(amount,reservation.id);
      return Number(result.changes)===1;
    },
    used(date=new Date()){return Number(total.get(monthInBrazil(date)).total);},
    close(){db.close();}
  };
}
