import { createHash } from "node:crypto";
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";

const registerPath = "reports/register.json";
const privateBlob = { access: "private" };

export function blobReports(samples) {
  const seed = samples.map(issue => ({ issue: { ...issue, sample: true, version: 1 } }));
  const seedNumber = Math.max(0, ...samples.map(issue => Number(issue.id.slice(3))));

  async function read() {
    const blob = await get(registerPath, { ...privateBlob, useCache: false });
    if (!blob) return { rows: structuredClone(seed), etag: undefined };
    if (blob.statusCode !== 200) throw new Error("Could not read the report register.");
    return { rows: await new Response(blob.stream).json(), etag: blob.blob.etag };
  }

  async function change(edit) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const { rows, etag } = await read();
      const { issue, changed } = await edit(rows);
      if (!changed) return issue;
      try {
        await put(registerPath, JSON.stringify(rows), {
          ...privateBlob,
          contentType: "application/json",
          ifMatch: etag,
        });
        return issue;
      } catch (error) {
        if (!(error instanceof BlobPreconditionFailedError) &&
            !(!etag && error instanceof BlobError && /already exists/i.test(error.message))) throw error;
      }
    }
    throw Object.assign(new Error("The register is busy. Try again."), { status: 503 });
  }

  return {
    list: async () => (await read()).rows.map(row => row.issue),
    photo: async number => {
      const row = (await read()).rows.find(row => row.issue.id === "JD-" + number);
      if (!row?.photoPath) return null;
      const photo = await get(row.photoPath, privateBlob);
      return photo?.statusCode === 200 ? Buffer.from(await new Response(photo.stream).arrayBuffer()) : null;
    },
    create: (requestId, submit) => change(async rows => {
      const prior = rows.find(row => row.requestId === requestId);
      if (prior) return { issue: prior.issue, changed: false };
      const number = Math.max(seedNumber, Number(rows[0]?.issue.id.slice(3) ?? 0)) + 1;
      const { issue, evidence } = submit("JD-" + number);
      let photoPath;
      if (evidence) {
        const hash = createHash("sha256").update(evidence).digest("hex");
        photoPath = `reports/photos/${hash}.jpg`;
        try {
          await put(photoPath, evidence, { ...privateBlob, contentType: "image/jpeg" });
        } catch (error) {
          if (!(error instanceof BlobError) || !/already exists/i.test(error.message)) throw error;
        }
      }
      rows.unshift({ issue, requestId, photoPath });
      return { issue, changed: true };
    }),
    update: (number, edit) => change(rows => {
      const row = rows.find(row => row.issue.id === "JD-" + number);
      return { issue: edit(row?.issue), changed: true };
    }),
  };
}
