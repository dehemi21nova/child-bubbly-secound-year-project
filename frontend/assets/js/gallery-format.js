function galleryEscape(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, char => entities[char]);
}

function galleryArg(value) {
    return galleryEscape(JSON.stringify(String(value ?? "")));
}
