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
    "2026-11-05|20:00|1": { takim: "Kampüs FC", telefon: "0532 111 22 33", ucret: 1800 },
    "2026-11-05|20:00|2": { takim: "Mühendisler", telefon: "0555 444 55 66", ucret: 1800 }
};

let rezervasyonlar = JSON.parse(localStorage.getItem("osmangazi_rezervasyon")) || ornekVeriler;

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

// Elemanlar
const tarihSec = document.getElementById("tarihSec");
const fiyatBilgi = document.getElementById("fiyatBilgi");
const dolulukOzet = document.getElementById("dolulukOzet");
const dolulukTablosu = document.getElementById("dolulukTablosu");
const formMesaj = document.getElementById("formMesaj");
const form = document.getElementById("rezervasyonForm");
const formTarih = document.getElementById("formTarih");
const formSaat = document.getElementById("formSaat");
const formSaha = document.getElementById("formSaha");
const formTakim = document.getElementById("formTakim");
const formTelefon = document.getElementById("formTelefon");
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

function tabloyuCiz() {
    const seciliTarih = tarihSec.value;
    fiyatBilgi.textContent = ucretHesapla(seciliTarih).etiket;
    dolulukTablosu.innerHTML = "";
    let doluSayisi = 0;

    SAATLER.forEach((saatObj) => {
        const tr = document.createElement("tr");

        const tdSaat = document.createElement("td");
        tdSaat.innerHTML = `<strong>${saatObj.etiket}</strong>`;
        tr.appendChild(tdSaat);

        [1, 2].forEach((saha) => {
            const td = document.createElement("td");
            const anahtar = anahtarOlustur(seciliTarih, saatObj.baslangic, saha);
            const kayit = rezervasyonlar[anahtar];

            if (kayit) {
                doluSayisi++;
                td.className = "slot-dolu";
                td.innerHTML = `
                    <span class="takim">${kayit.takim}</span>
                    <span class="tel">${kayit.telefon} · ${kayit.ucret} TL</span>
                    <button type="button" class="btn-sil" onclick="rezervasyonSil('${anahtar}')">İptal Et</button>
                `;
            } else {
                td.className = "slot-bos";
                td.textContent = "Boş · Seç";
                td.onclick = () => {
                    formTarih.value = seciliTarih;
                    formSaat.value = saatObj.baslangic;
                    formSaha.value = String(saha);
                    formUcretGuncelle();
                    formMesajGoster(`${seciliTarih} · ${saatObj.etiket} · Saha ${saha} seçildi.`, "basari");
                    formTakim.focus();
                };
            }
            tr.appendChild(td);
        });

        dolulukTablosu.appendChild(tr);
    });

    const toplamSlot = SAATLER.length * 2;
    dolulukOzet.textContent = `${doluSayisi} / ${toplamSlot} Dolu · ${toplamSlot - doluSayisi} Boş`;
}

function formUcretGuncelle() {
    const { ucret } = ucretHesapla(formTarih.value);
    formUcret.textContent = `Ücret: ${ucret.toLocaleString("tr-TR")} TL`;
}

function rezervasyonSil(anahtar) {
    if (confirm("Bu rezervasyonu iptal etmek istiyor musunuz?")) {
        delete rezervasyonlar[anahtar];
        kaydetVeYenile();
        formMesajGoster("Rezervasyon iptal edildi, saat tekrar boş.", "basari");
    }
}

form.addEventListener("submit", (e) => {
    e.preventDefault();

    const tarih = formTarih.value;
    const saat = formSaat.value;
    const saha = formSaha.value;
    const takim = formTakim.value.trim();
    const telefon = formTelefon.value.trim();
    const { ucret } = ucretHesapla(tarih);

    const anahtar = anahtarOlustur(tarih, saat, saha);

    // Tek satırlık çakışma kontrolü
    if (rezervasyonlar[anahtar]) {
        formMesajGoster(
            `Çakışma engellendi: ${tarih} · ${saat} · Saha ${saha} zaten "${rezervasyonlar[anahtar].takim}" adına dolu.`,
            "hata"
        );
        return;
    }

    rezervasyonlar[anahtar] = { takim, telefon, ucret };
    tarihSec.value = tarih;
    form.reset();
    formTarih.value = tarih;
    formSaat.value = saat;
    formSaha.value = saha;
    formUcretGuncelle();
    kaydetVeYenile();
    formMesajGoster(`Kaydedildi: ${takim} · Saha ${saha} (${saat}).`, "basari");
});

tarihSec.addEventListener("change", () => {
    formTarih.value = tarihSec.value;
    formUcretGuncelle();
    tabloyuCiz();
});
formTarih.addEventListener("change", formUcretGuncelle);

tarihSec.value = "2026-11-05";
formTarih.value = "2026-11-05";
formUcretGuncelle();
tabloyuCiz();