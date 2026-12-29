import type { Metadata } from "next";
import { UploadDropzone } from "@/components/upload-dropzone";
import { requireUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Upload | Private Youtube" };

export default async function UploadPage() {
  await requireUserId();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">Upload videos</h1>
      <UploadDropzone />
    </div>
  );
}
