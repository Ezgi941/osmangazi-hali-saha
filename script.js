const SAATLER = [
    { baslangic: "17:00", etiket: "17:00 – 18:00" },
    { baslangic: "18:00", etiket: "18:00 – 19:00" },
    { baslangic: "19:00", etiket: "19:00 – 20:00" },
    { baslangic: "20:00", etiket: "20:00 – 21:00" },
    { baslangic: "21:00", etiket: "21:00 – 22:00" },
    { baslangic: "22:00", etiket: "22:00 – 23:00" },
    { baslangic: "23:00", etiket: "23:00 – 00:00" },
    { baslangic: "00:00", etiket: "00:00 – 01:00" }
];

// (gün, saat, saha) üçlüsüyle tek satırlık çakışma anahtarı
const anahtarOlustur = (tarih, saat, saha) => `${tarih}|${saat}|${saha}`;

const ornekVeriler = {
    "2026-11-05|20:00|1": { takim: "Kampüs FC", telefon: "0532 111 22 33", ucret: 1800, odeme: "Ödendi" },
    "2026-11-05|20:00|2": { takim: "Mühendisler", telefon: "0555 444 55 66", ucret: 1800, odeme: "Kapora" }
};

let rezervasyonlar = JSON.parse(localStorage.getItem("osmangazi_rezervasyon")) || structuredClone(ornekVeriler);

function escapeHtml(metin) {
    return String(metin)
        .replaceAll("&", "&")
        .replaceAll("<", "<")
        .replaceAll(">", ">")
        .replaceAll('"', """)
        .replaceAll("'", "'");
}

// Görünüm geçişi (Ana Sayfa <-> Randevu Al)
const views = {
    home: document.getElementById("homeView"),
    booking: document.getElementById("bookingView")
};
const navButtons = document.querySelectorAll("[data-view]");

function sayfaGoster(viewName) {
    Object.entries(views).forEach(([key, el]) => {
        el.classList.toggle("active", key === viewName);
    });
    navButtons.forEach((btn) => {
        if (btn.classList.contains("nav-btn")) {
            btn.classList.toggle("active", btn.dataset.view === viewName);
        }
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach((btn) => {
    btn.addEventListener("click", () => sayfaGoster(btn.dataset.view));
});
document.getElementById("heroRandevuBtn").addEventListener("click", () => sayfaGoster("booking"));

// Tema yönetimi
const temaBtn = document.getElementById("temaBtn");
function temaUygula(koyuMu) {
    document.body.classList.toggle("dark", koyuMu);
    temaBtn.textContent = koyuMu ? "Açık Tema" : "Koyu Tema";
    localStorage.setItem("osmangazi_tema", koyuMu ? "dark" : "light");
}
temaUygula(localStorage.getItem("osmangazi_tema") === "dark");
temaBtn.addEventListener("click", () => {
    temaUygula(!document.body.classList.contains("dark"));
});

// Elemanlar
const tarihSec = document.getElementById("tarihSec");
const fiyatBilgi = document.getElementById("fiyatBilgi");
const dolulukOzet = document.getElementById("dolulukOzet");
const ciroOzet = document.getElementById("ciroOzet");
const dolulukTablosu = document.getElementById("dolulukTablosu");
const aramaInput = document.getElementById("aramaInput");
const sahaFiltre = document.getElementById("sahaFiltre");
const formMesaj = document.getElementById("formMesaj");
const form = document.getElementById("rezervasyonForm");
const formTarih = document.getElementById("formTarih");
const formSaat = document.getElementById("formSaat");
const formSaha = document.getElementById("formSaha");
const formTakim = document.getElementById("formTakim");
const formTelefon = document.getElementById("formTelefon");
const formOdeme = document.getElementById("formOdeme");
const formUcret = document.getElementById("formUcret");

function ucretHesapla(tarihStr) {
    const gun = new Date(tarihStr + "T00:00:00").getDay();
    const haftaSonuMu = gun === 0 || gun === 6;
    return {
        ucret: haftaSonuMu ? 2200 : 1800,
        etiket: haftaSonuMu ? "Hafta sonu: 2.200 TL" : "Hafta içi: 1.800 TL"
    };
}

function formMesajGoster(metin, tip) {
    formMesaj.textContent = metin;
    formMesaj.className = `form-mesaj ${tip}`;
}

function kaydetVeYenile() {
    localStorage.setItem("osmangazi_rezervasyon", JSON.stringify(rezervasyonlar));
    tabloyuCiz();
}

function sutunFiltresiniUygula() {
    const seciliSaha = sahaFiltre.value;
    document.querySelectorAll("th[data-col]").forEach((th) => {
        const gizle = seciliSaha !== "all" && th.dataset.col !== seciliSaha;
        th.classList.toggle("col-gizli", gizle);
    });
}

function tabloyuCiz() {
    const seciliTarih = tarihSec.value;
    const arama = aramaInput.value.trim().toLocaleLowerCase("tr-TR");
    const seciliSaha = sahaFiltre.value;

    sutunFiltresiniUygula();
    fiyatBilgi.textContent = ucretHesapla(seciliTarih).etiket;
    dolulukTablosu.innerHTML = "";

    let doluSayisi = 0;
    let gunlukCiro = 0;

    SAATLER.forEach((saatObj) => {
        const tr = document.createElement("tr");

        const tdSaat = document.createElement("td");
        tdSaat.innerHTML = `<strong>${saatObj.etiket}</strong>`;
        tr.appendChild(tdSaat);

        [1, 2].forEach((saha) => {
            const td = document.createElement("td");
            const gizliSutun = seciliSaha !== "all" && String(saha) !== seciliSaha;
            if (gizliSutun) {
                td.className = "col-gizli";
                tr.appendChild(td);
                return;
            }

            const anahtar = anahtarOlustur(seciliTarih, saatObj.baslangic, saha);
            const kayit = rezervasyonlar[anahtar];

            if (kayit) {
                doluSayisi++;
                gunlukCiro += Number(kayit.ucret) || 0;
                const odemeDurumu = kayit.odeme === "Ödendi" ? "Ödendi" : "Kapora";
                const eslesiyor = !arama ||
                    kayit.takim.toLocaleLowerCase("tr-TR").includes(arama) ||
                    kayit.telefon.toLocaleLowerCase("tr-TR").includes(arama);

                td.className = `slot-dolu${eslesiyor ? "" : " slot-eslesmedi"}`;
                td.innerHTML = `
                    <span class="takim">${escapeHtml(kayit.takim)}</span>
                    <span class="tel">${escapeHtml(kayit.telefon)} · ${Number(kayit.ucret).toLocaleString("tr-TR")} TL</span>
                    <div class="slot-actions">
                        <button type="button" class="btn-odeme ${odemeDurumu === "Ödendi" ? "odendi" : "kapora"}" data-action="odeme" data-key="${escapeHtml(anahtar)}">${odemeDurumu}</button>
                        <button type="button" class="btn-sil" data-action="sil" data-key="${escapeHtml(anahtar)}">İptal Et</button>
                    </div>
                `;
            } else {
                td.className = `slot-bos${arama ? " slot-eslesmedi" : ""}`;
                td.textContent = "Boş · Seç";
                td.dataset.action = "sec";
                td.dataset.tarih = seciliTarih;
                td.dataset.saat = saatObj.baslangic;
                td.dataset.etiket = saatObj.etiket;
                td.dataset.saha = String(saha);
            }
            tr.appendChild(td);
        });

        dolulukTablosu.appendChild(tr);
    });

    const toplamSlot = SAATLER.length * (seciliSaha === "all" ? 2 : 1);
    dolulukOzet.textContent = `${doluSayisi} / ${toplamSlot} Dolu · ${toplamSlot - doluSayisi} Boş`;
    ciroOzet.textContent = `Günlük Ciro: ${gunlukCiro.toLocaleString("tr-TR")} TL`;
}

dolulukTablosu.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    if (action === "sec") {
        formTarih.value = target.dataset.tarih;
        formSaat.value = target.dataset.saat;
        formSaha.value = target.dataset.saha;
        formUcretGuncelle();
        formMesajGoster(`${target.dataset.tarih} · ${target.dataset.etiket} · Saha ${target.dataset.saha} seçildi.`, "basari");
        formTakim.focus();
        return;
    }

    const anahtar = target.dataset.key;
    if (!rezervasyonlar[anahtar]) return;

    if (action === "odeme") {
        rezervasyonlar[anahtar].odeme = rezervasyonlar[anahtar].odeme === "Ödendi" ? "Kapora" : "Ödendi";
        kaydetVeYenile();
        formMesajGoster(`Ödeme durumu "${rezervasyonlar[anahtar].odeme}" olarak güncellendi.`, "basari");
    } else if (action === "sil") {
        if (confirm("Bu rezervasyonu iptal etmek istiyor musunuz?")) {
            delete rezervasyonlar[anahtar];
            kaydetVeYenile();
            formMesajGoster("Rezervasyon iptal edildi, saat tekrar boş.", "basari");
        }
    }
});

function formUcretGuncelle() {
    const { ucret } = ucretHesapla(formTarih.value);
    formUcret.textContent = `Ücret: ${ucret.toLocaleString("tr-TR")} TL`;
}

form.addEventListener("submit", (e) => {
    e.preventDefault();

    const tarih = formTarih.value;
    const saat = formSaat.value;
    const saha = formSaha.value;
    const takim = formTakim.value.trim();
    const telefon = formTelefon.value.trim();
    const odeme = formOdeme.value;
    const { ucret } = ucretHesapla(tarih);

    const anahtar = anahtarOlustur(tarih, saat, saha);

    if (rezervasyonlar[anahtar]) {
        formMesajGoster(
            `Çakışma engellendi: ${tarih} · ${saat} · Saha ${saha} zaten "${rezervasyonlar[anahtar].takim}" adına dolu.`,
            "hata"
        );
        return;
    }

    rezervasyonlar[anahtar] = { takim, telefon, ucret, odeme };
    tarihSec.value = tarih;
    form.reset();
    formTarih.value = tarih;
    formSaat.value = saat;
    formSaha.value = saha;
    formOdeme.value = odeme;
    formUcretGuncelle();
    kaydetVeYenile();
    formMesajGoster(`Kaydedildi: ${takim} · Saha ${saha} (${saat}) · ${odeme}.`, "basari");
});

document.getElementById("disaAktarBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(rezervasyonlar, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `osmangazi-rezervasyon-${tarihSec.value || "yedek"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    formMesajGoster("Rezervasyon yedeği JSON olarak indirildi.", "basari");
});

document.getElementById("sifirlaBtn").addEventListener("click", () => {
    if (!confirm("Tüm kayıtlar silinip örnek verilere dönülsün mü?")) return;
    rezervasyonlar = structuredClone(ornekVeriler);
    kaydetVeYenile();
    formMesajGoster("Örnek rezervasyon verilerine geri dönüldü.", "basari");
});

tarihSec.addEventListener("change", () => {
    formTarih.value = tarihSec.value;
    formUcretGuncelle();
    tabloyuCiz();
});
formTarih.addEventListener("change", formUcretGuncelle);
aramaInput.addEventListener("input", tabloyuCiz);
sahaFiltre.addEventListener("change", tabloyuCiz);

tarihSec.value = "2026-11-05";
formTarih.value = "2026-11-05";
formUcretGuncelle();
tabloyuCiz();