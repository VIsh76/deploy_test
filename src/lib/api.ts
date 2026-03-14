// Frontend API helper functions (call from components)
export async function generatePdfFromForm(formData: any): Promise<Blob> {
    const res = await fetch("http://localhost:8000/generate-pdf", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });
  
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`PDF generation failed: ${res.status} ${text}`);
    }
  
    return await res.blob();
  }
  
  export async function saveJsonToServer(formData: any) {
    const res = await fetch("http://localhost:8000/save-json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });
  
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Save JSON failed: ${res.status} ${text}`);
    }
  
    return await res.json();
  }