(() => {
    const billTableBody = document.querySelector("#bill-table tbody");
    const grandTotalEl = document.getElementById("grand-total");
    const statusMessageEl = document.getElementById("status-message");
    const saveBillButton = document.getElementById("save-bill");
    const clearBillButton = document.getElementById("clear-bill");
    const startCameraButton = document.getElementById("start-camera");
    const stopCameraButton = document.getElementById("stop-camera");
    const uploadInput = document.getElementById("barcode-upload");

    const billItems = new Map();
    let html5QrCode = null;

    function csrfToken() {
        const match = document.cookie.match(/csrftoken=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : "";
    }

    function money(value) {
        return Number(value).toFixed(2);
    }

    function setStatus(message, type = "muted") {
        statusMessageEl.className = `small text-${type} mt-3`;
        statusMessageEl.textContent = message;
    }

    function renderBill() {
        billTableBody.innerHTML = "";
        let grandTotal = 0;

        billItems.forEach((item) => {
            const lineTotal = item.price * item.quantity;
            grandTotal += lineTotal;

            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${item.barcode}</td>
                <td>${item.name}</td>
                <td class="text-end">${money(item.price)}</td>
                <td class="text-end">${item.quantity}</td>
                <td class="text-end">${money(lineTotal)}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-danger" data-barcode="${item.barcode}">Remove</button>
                </td>
            `;
            billTableBody.appendChild(row);
        });

        grandTotalEl.textContent = money(grandTotal);
        billTableBody.querySelectorAll("button[data-barcode]").forEach((button) => {
            button.addEventListener("click", () => {
                billItems.delete(button.dataset.barcode);
                renderBill();
            });
        });
    }

    async function fetchProduct(barcode) {
        const response = await fetch(`${window.BILLING_URLS.productLookup}${encodeURIComponent(barcode)}/`);
        if (!response.ok) {
            throw new Error("Product not found");
        }
        return response.json();
    }

    async function addBarcode(barcode) {
        const normalized = String(barcode).trim();
        if (!normalized) {
            return;
        }

        try {
            const product = await fetchProduct(normalized);
            const existing = billItems.get(product.barcode);
            if (existing) {
                existing.quantity += 1;
            } else {
                billItems.set(product.barcode, { ...product, quantity: 1 });
            }
            renderBill();
            setStatus(`Added ${product.name}`, "success");
        } catch (error) {
            setStatus(error.message, "danger");
        }
    }

    async function startScanner() {
        if (!window.Html5Qrcode) {
            setStatus("Scanner library is still loading.", "warning");
            return;
        }

        if (!html5QrCode) {
            html5QrCode = new Html5Qrcode("scanner");
        }

        try {
            const cameras = await Html5Qrcode.getCameras();
            if (!cameras.length) {
                setStatus("No camera found.", "danger");
                return;
            }

            await html5QrCode.start(
                cameras[0].id,
                {
                    fps: 10,
                    qrbox: { width: 240, height: 120 },
                    aspectRatio: 1.6,
                    disableFlip: false,
                    formatsToSupport: [
                        Html5QrcodeSupportedFormats.CODE_128,
                        Html5QrcodeSupportedFormats.EAN_13,
                        Html5QrcodeSupportedFormats.EAN_8,
                        Html5QrcodeSupportedFormats.CODE_39,
                        Html5QrcodeSupportedFormats.UPC_A,
                        Html5QrcodeSupportedFormats.UPC_E,
                    ],
                },
                async (decodedText) => {
                    await addBarcode(decodedText);
                }
            );

            startCameraButton.disabled = true;
            stopCameraButton.disabled = false;
            setStatus("Camera scanner ready.", "success");
        } catch (error) {
            setStatus(`Camera error: ${error.message}`, "danger");
        }
    }

    async function stopScanner() {
        if (!html5QrCode) {
            return;
        }

        try {
            await html5QrCode.stop();
            startCameraButton.disabled = false;
            stopCameraButton.disabled = true;
            setStatus("Camera stopped.", "muted");
        } catch (error) {
            setStatus(`Unable to stop camera: ${error.message}`, "danger");
        }
    }

    uploadInput.addEventListener("change", async () => {
        const file = uploadInput.files && uploadInput.files[0];
        if (!file) {
            return;
        }

        if (!html5QrCode) {
            html5QrCode = new Html5Qrcode("scanner");
        }

        try {
            const decodedText = await html5QrCode.scanFile(file, true);
            await addBarcode(decodedText);
            setStatus("Image decoded successfully.", "success");
        } catch (error) {
            setStatus(`Could not decode image: ${error.message}`, "danger");
        } finally {
            uploadInput.value = "";
        }
    });

    saveBillButton.addEventListener("click", async () => {
        const items = Array.from(billItems.values()).map((item) => ({
            barcode: item.barcode,
            quantity: item.quantity,
        }));

        if (!items.length) {
            setStatus("Add at least one item before saving.", "warning");
            return;
        }

        try {
            const response = await fetch(window.BILLING_URLS.saveBill, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": csrfToken(),
                },
                body: JSON.stringify({ items }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Unable to save bill");
            }

            billItems.clear();
            renderBill();
            setStatus(`Bill saved. ID ${data.bill_id}`, "success");
        } catch (error) {
            setStatus(error.message, "danger");
        }
    });

    clearBillButton.addEventListener("click", () => {
        billItems.clear();
        renderBill();
        setStatus("Bill cleared.", "muted");
    });

    startCameraButton.addEventListener("click", startScanner);
    stopCameraButton.addEventListener("click", stopScanner);

    renderBill();
})();
