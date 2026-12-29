import type { Metadata } from "next";
import { UploadDropzone } from "@/components/upload-dropzone";
import { requireCreatorId } from "@/lib/auth";

export const metadata: Metadata = { title: "Upload | CloneTube" };

export default async function UploadPage() {
  await requireCreatorId();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">Upload videos</h1>
      <UploadDropzone />
    </div>
  );
}
