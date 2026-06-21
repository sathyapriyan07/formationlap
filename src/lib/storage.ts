import { supabase } from "./db";

export async function uploadImage(
  file: File,
  entity: string,
  id: string
): Promise<string | null> {
  const ext = file.name.split(".").pop() || "png";
  const ts = Date.now();
  const path = `${entity}/${id}_${ts}.${ext}`;

  if (supabase) {
    const { error } = await supabase.storage.from("images").upload(path, file, {
      upsert: true,
    });
    if (error) {
      console.error("Supabase upload error:", error);
      return null;
    }
    const { data: publicUrl } = supabase.storage.from("images").getPublicUrl(path);
    return publicUrl.publicUrl;
  }

  // localStorage fallback: read as data URL
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export async function deleteImage(path: string): Promise<void> {
  if (!supabase) return;
  await supabase.storage.from("images").remove([path]);
}
