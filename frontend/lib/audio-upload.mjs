const MAX_SIZE = 50 * 1024 * 1024;

export function validateAudioFile(file) {
  if (!file) return "Chọn một tệp MP3.";
  if (!/\.mp3$/i.test(file.name) || file.type !== "audio/mpeg") {
    return "Chỉ chấp nhận tệp MP3.";
  }
  if (file.size > MAX_SIZE) return "Tệp vượt quá 50 MB.";
  return null;
}

export function createAudioForm({ file, title, tierId, rights }) {
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (!trimmedTitle) throw new Error("Thiếu tiêu đề bài nhạc.");
  if (!/^[1-9]\d*$/.test(String(tierId)) || !Number.isSafeInteger(Number(tierId))) {
    throw new Error("Hạng giá không hợp lệ.");
  }
  const form = new FormData();
  form.append("title", trimmedTitle);
  form.append("tier_id", String(tierId));
  form.append("audio", file);
  if(rights){form.append('rights_clearance_type',rights.rights_clearance_type);form.append('rights_attested',String(rights.rights_attested));form.append('auth_doc_id',rights.auth_doc_id);form.append('rights_splits',JSON.stringify(rights.rights_splits));}
  return form;
}

export function activeTiers(payload) {
  return Array.isArray(payload?.data)
    ? payload.data.filter((tier) => tier.is_active !== false)
    : [];
}
