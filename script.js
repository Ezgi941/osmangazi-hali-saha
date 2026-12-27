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

const STORAGE_KEY = "osmangazi_rezervasyon";
const TEMA_KEY = "osmangazi_tema";

const $ = id => document.getElementById(id);

const anahtarOlustur = (tarih, saat, saha) =>
    `${tarih}|${saat}|${saha}`;

// TARİH VE PARA YARDIMCILARI

function tarihFormatla(tarih) {
    const yil = tarih.getFullYear();
    const ay = String(tarih.getMonth() + 1).padStart(2, "0");
    const gun = String(tarih.getDate()).padStart(2, "0");

    return `${yil}-${ay}-${gun}`;
}

function bugunTarihi() {
    return tarihFormatla(new Date());
}

function tarihOku(tarih) {
    return new Date(tarih + "T12:00:00");
}

function paraFormatla(tutar) {
    return Number(tutar).toLocaleString("tr-TR") + " TL";
}

function ucretHesapla(tarihStr) {
    const gun = tarihOku(tarihStr).getDay();
    const haftaSonu = gun === 0 || gun === 6;

    return {
        ucret: haftaSonu ? 2200 : 1800,
        etiket: haftaSonu
            ? "Hafta sonu: 2.200 TL"
            : "Hafta içi: 1.800 TL"
    };
}

// ESKİ KAYITLARI KORU

function kayitlariYukle() {
    const veri = localStorage.getItem(STORAGE_KEY);

    if (veri === null) {
        return {};
    }

    const sonuc = JSON.parse(veri);

    if (!sonuc || typeof sonuc !== "object" ||
        Array.isArray(sonuc)) {
        throw new Error("Rezervasyon verisi geçersiz.");
    }

    return sonuc;
}

let rezervasyonlar = {};
let duzenlenenAnahtar = null;
let depolamaHatasi = false;

try {
    rezervasyonlar = kayitlariYukle();
} catch (hata) {
    depolamaHatasi = true;
    alert(
        "Kayıtlar okunamadı. Verilerin korunması için " +
        "yeni kayıt işlemleri durduruldu."
    );
}

// ÖDEME HESAPLAMALARI

function alinanOdeme(kayit) {
    const ucret = Number(kayit.ucret) || 0;

    // Eski kayıtlarda ödeme bilgisi yoksa
    // henüz ödeme alınmamış kabul edilir.
    return Math.min(
        ucret,
        Math.max(0, Number(kayit.odeme) || 0)
    );
}

function kalanBorc(kayit) {
    return Math.max(
        0,
        Number(kayit.ucret) - alinanOdeme(kayit)
    );
}

function odemeDurumu(kayit) {
    const odeme = alinanOdeme(kayit);

    if (kalanBorc(kayit) === 0) {
        return "odendi";
    }

    return odeme > 0 ? "kapora" : "odenmedi";
}

function odemeEtiketi(kayit) {
    const durum = odemeDurumu(kayit);

    if (durum === "odendi") return "Ödendi";
    if (durum === "kapora") return "Kapora alındı";

    return "Ödenmedi";
}

// SAYFA GEÇİŞLERİ

function sayfaGoster(viewName) {
    $("homeView").classList.toggle(
        "active", viewName === "home"
    );

    $("bookingView").classList.toggle(
        "active", viewName === "booking"
    );

    document.querySelectorAll(".nav-btn[data-view]")
        .forEach(btn => {
            btn.classList.toggle(
                "active",
                btn.dataset.view === viewName
            );
        });

    if (viewName === "booking") {
        tabloyuCiz();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]")
    .forEach(btn => {
        btn.addEventListener("click", () => {
            sayfaGoster(btn.dataset.view);
        });
    });

$("heroRandevuBtn").addEventListener("click", () => {
    sayfaGoster("booking");
});

// KOYU TEMA

function temaUygula(koyuMu) {
    document.body.classList.toggle("dark", koyuMu);

    $("temaBtn").textContent = koyuMu
        ? "☀️ Açık Tema"
        : "🌙 Koyu Tema";
}

temaUygula(localStorage.getItem(TEMA_KEY) === "dark");

$("temaBtn").addEventListener("click", () => {
    const koyuMu = !document.body.classList.contains("dark");

    temaUygula(koyuMu);

    localStorage.setItem(
        TEMA_KEY,
        koyuMu ? "dark" : "light"
    );
});

// FORM ELEMANLARI

const tarihSec = $("tarihSec");
const form = $("rezervasyonForm");
const formTarih = $("formTarih");
const formSaat = $("formSaat");
const formSaha = $("formSaha");
const formTakim = $("formTakim");
const formTelefon = $("formTelefon");
const formOdeme = $("formOdeme");
const formMesaj = $("formMesaj");
const dolulukTablosu = $("dolulukTablosu");

function formMesajGoster(metin, tip) {
    formMesaj.textContent = metin;
    formMesaj.className = `form-mesaj ${tip}`;
}

function formMesajGizle() {
    formMesaj.className = "form-mesaj gizli";
}

function formUcretGuncelle() {
    if (!formTarih.value) return;

    const anahtar = anahtarOlustur(
        formTarih.value,
        formSaat.value,
        formSaha.value
    );

    const eskiKayit = rezervasyonlar[duzenlenenAnahtar];

    const ucret = eskiKayit && anahtar === duzenlenenAnahtar
        ? Number(eskiKayit.ucret)
        : ucretHesapla(formTarih.value).ucret;

    const odeme = Number(formOdeme.value) || 0;

    $("formUcret").textContent =
        `Ücret: ${paraFormatla(ucret)}`;

    $("formKalan").textContent =
        `Kalan: ${paraFormatla(Math.max(0, ucret - odeme))}`;

    formOdeme.max = String(ucret);

    return ucret;
}

// GÜNLÜK VE HAFTALIK İSTATİSTİKLER

function istatistikleriGuncelle() {
    const seciliTarih = tarihSec.value;

    const gunlukKayitlar = Object.entries(rezervasyonlar)
        .filter(([anahtar]) => anahtar.split("|")[0] === seciliTarih)
        .map(([, kayit]) => kayit);

    const ciro = gunlukKayitlar.reduce(
        (toplam, kayit) => toplam + Number(kayit.ucret), 0
    );

    const tahsilat = gunlukKayitlar.reduce(
        (toplam, kayit) => toplam + alinanOdeme(kayit), 0
    );

    const haftaBaslangic = tarihOku(seciliTarih);
    const gun = haftaBaslangic.getDay();

    // Pazartesi haftanın ilk günü.
    haftaBaslangic.setDate(
        haftaBaslangic.getDate() - ((gun + 6) % 7)
    );

    const haftaBitis = new Date(haftaBaslangic);
    haftaBitis.setDate(haftaBitis.getDate() + 7);

    const baslangic = tarihFormatla(haftaBaslangic);
    const bitis = tarihFormatla(haftaBitis);

    const haftalikCiro = Object.entries(rezervasyonlar)
        .filter(([anahtar]) => {
            const tarih = anahtar.split("|")[0];
            return tarih >= baslangic && tarih < bitis;
        })
        .reduce(
            (toplam, [, kayit]) => toplam + Number(kayit.ucret),
            0
        );

    const dolu = gunlukKayitlar.length;
    const toplam = SAATLER.length * 2;

    $("statDoluluk").textContent = `${dolu} / ${toplam}`;
    $("statCiro").textContent = paraFormatla(ciro);
    $("statTahsilat").textContent = paraFormatla(tahsilat);
    $("statBorc").textContent = paraFormatla(ciro - tahsilat);
    $("statHafta").textContent = paraFormatla(haftalikCiro);

    $("statOran").textContent =
        `%${Math.round(dolu / toplam * 100)}`;

    $("dolulukOzet").textContent =
        `${dolu} / ${toplam} Dolu · ${toplam - dolu} Boş`;
}

// KAYDETME

function kaydetVeYenile(yeniVeri) {
    if (depolamaHatasi) {
        formMesajGoster(
            "Depolama hatası nedeniyle işlem yapılamıyor.",
            "hata"
        );
        return false;
    }

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(yeniVeri)
        );

        rezervasyonlar = yeniVeri;
        tabloyuCiz();
        return true;

    } catch (hata) {
        formMesajGoster(
            "Kayıt yapılamadı. Tarayıcı depolamasını kontrol et.",
            "hata"
        );
        return false;
    }
}

// GÜVENLİ METİN ELEMANI

function metinElemani(etiket, sinif, metin) {
    const el = document.createElement(etiket);
    el.className = sinif;
    el.textContent = metin;
    return el;
}

function butonOlustur(metin, sinif, islem) {
    const btn = document.createElement("button");

    btn.type = "button";
    btn.className = sinif;
    btn.textContent = metin;
    btn.addEventListener("click", islem);

    return btn;
}

// BOŞ SAAT SEÇME

function bosSaatSec(tarih, saat, saha) {
    duzenlemeSifirla();

    formTarih.value = tarih;
    formSaat.value = saat;
    formSaha.value = String(saha);

    formUcretGuncelle();

    formMesajGoster(
        `${tarih} · ${saat} · Saha ${saha} seçildi.`,
        "basari"
    );

    formTakim.focus();

    if (window.innerWidth <= 900) {
        document.querySelector(".form-card")
            .scrollIntoView({ behavior: "smooth" });
    }
}

// REZERVASYON DÜZENLEME

function rezervasyonDuzenle(anahtar) {
    const kayit = rezervasyonlar[anahtar];
    if (!kayit) return;

    const [tarih, saat, saha] = anahtar.split("|");

    duzenlenenAnahtar = anahtar;

    formTarih.value = tarih;
    formSaat.value = saat;
    formSaha.value = saha;
    formTakim.value = kayit.takim;
    formTelefon.value = kayit.telefon;
    formOdeme.value = alinanOdeme(kayit);

    $("formBaslik").textContent = "Rezervasyonu Düzenle";
    $("kaydetBtn").textContent = "Güncelle";
    $("duzenlemeVazgec").classList.remove("gizli");

    formUcretGuncelle();
    formMesajGoster("Düzenleme modu açık.", "basari");

    formTakim.focus();

    document.querySelector(".form-card")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function duzenlemeSifirla() {
    duzenlenenAnahtar = null;

    form.reset();
    formTarih.value = tarihSec.value;
    formOdeme.value = 0;

    $("formBaslik").textContent = "Rezervasyon Oluştur";
    $("kaydetBtn").textContent = "Kaydet";
    $("duzenlemeVazgec").classList.add("gizli");

    formMesajGizle();
    formUcretGuncelle();
}

$("duzenlemeVazgec").addEventListener("click", () => {
    duzenlemeSifirla();
});

// REZERVASYON İPTALİ

function rezervasyonSil(anahtar) {
    const kayit = rezervasyonlar[anahtar];
    if (!kayit) return;

    if (!confirm(
        `${kayit.takim} rezervasyonu iptal edilsin mi?`
    )) return;

    const yeniVeri = { ...rezervasyonlar };
    delete yeniVeri[anahtar];

    if (kaydetVeYenile(yeniVeri)) {
        if (duzenlenenAnahtar === anahtar) {
            duzenlemeSifirla();
        }

        formMesajGoster(
            "Rezervasyon iptal edildi.",
            "basari"
        );
    }
}

// ÖDEME ALMA

function odemeAl(anahtar) {
    const kayit = rezervasyonlar[anahtar];
    if (!kayit) return;

    const kalan = kalanBorc(kayit);

    if (kalan <= 0) {
        formMesajGoster("Ödeme zaten tamamlanmış.", "basari");
        return;
    }

    const giris = prompt(
        `Kalan borç: ${paraFormatla(kalan)}\n` +
        "Şimdi alınan ödeme tutarını girin:",
        String(kalan)
    );

    if (giris === null) return;

    const tutar = Number(giris.trim().replace(",", "."));

    if (!Number.isFinite(tutar) || tutar <= 0 || tutar > kalan) {
        formMesajGoster("Geçersiz ödeme tutarı.", "hata");
        return;
    }

    const yeniVeri = {
        ...rezervasyonlar,
        [anahtar]: {
            ...kayit,
            odeme: Math.round((alinanOdeme(kayit) + tutar) * 100) / 100
        }
    };

    if (kaydetVeYenile(yeniVeri)) {
        if (duzenlenenAnahtar === anahtar) {
            duzenlemeSifirla();
        }

        formMesajGoster("Ödeme kaydedildi.", "basari");
    }
}

// TAKVİMİ ÇİZ

function tabloyuCiz() {
    const seciliTarih = tarihSec.value;
    if (!seciliTarih) return;

    $("fiyatBilgi").textContent =
        ucretHesapla(seciliTarih).etiket;

    dolulukTablosu.replaceChildren();

    const arama = $("arama").value.trim().toLocaleLowerCase("tr-TR");
    const filtre = $("odemeFiltre").value;

    SAATLER.forEach(saatObj => {
        const tr = document.createElement("tr");

        const tdSaat = document.createElement("td");
        tdSaat.textContent = saatObj.etiket;
        tr.appendChild(tdSaat);

        [1, 2].forEach(saha => {
            const td = document.createElement("td");

            const anahtar = anahtarOlustur(
                seciliTarih,
                saatObj.baslangic,
                saha
            );

            const kayit = rezervasyonlar[anahtar];

            if (kayit) {
                td.className = "slot-dolu";

                const metin =
                    `${kayit.takim} ${kayit.telefon}`
                    .toLocaleLowerCase("tr-TR");

                const eslesmedi =
                    (arama && !metin.includes(arama)) ||
                    (filtre !== "hepsi" &&
                        odemeDurumu(kayit) !== filtre);

                if (eslesmedi) {
                    td.classList.add("slot-eslesmedi");
                }

                td.appendChild(
                    metinElemani("span", "takim", kayit.takim)
                );

                td.appendChild(
                    metinElemani("span", "tel", kayit.telefon)
                );

                td.appendChild(
                    metinElemani(
                        "span",
                        "odeme-bilgi",
                        `${paraFormatla(kayit.ucret)} · ${odemeEtiketi(kayit)}`
                    )
                );

                td.appendChild(
                    metinElemani(
                        "span",
                        "odeme-bilgi",
                        `Kalan: ${paraFormatla(kalanBorc(kayit))}`
                    )
                );

                const actions = document.createElement("div");
                actions.className = "slot-actions";

                actions.appendChild(
                    butonOlustur(
                        "Düzenle",
                        "btn-duzenle",
                        () => rezervasyonDuzenle(anahtar)
                    )
                );

                if (kalanBorc(kayit) > 0) {
                    actions.appendChild(
                        butonOlustur(
                            "Ödeme Al",
                            "btn-odeme",
                            () => odemeAl(anahtar)
                        )
                    );
                }

                actions.appendChild(
                    butonOlustur(
                        "İptal",
                        "btn-sil",
                        () => rezervasyonSil(anahtar)
                    )
                );

                td.appendChild(actions);

            } else {
                td.className = "slot-bos";

                td.appendChild(
                    butonOlustur(
                        "Boş · Seç",
                        "slot-sec",
                        () => bosSaatSec(
                            seciliTarih,
                            saatObj.baslangic,
                            saha
                        )
                    )
                );
            }

            tr.appendChild(td);
        });

        dolulukTablosu.appendChild(tr);
    });

    istatistikleriGuncelle();
}

// FORM KAYDETME VE ÇAKIŞMA KONTROLÜ

form.addEventListener("submit", e => {
    e.preventDefault();

    const tarih = formTarih.value;
    const saat = formSaat.value;
    const saha = formSaha.value;
    const takim = formTakim.value.trim();
    const telefon = formTelefon.value.trim();
    const odeme = Number(formOdeme.value);

    if (!tarih || !takim || !telefon) {
        formMesajGoster("Lütfen tüm alanları doldur.", "hata");
        return;
    }

    const anahtar = anahtarOlustur(tarih, saat, saha);
    const ucret = formUcretGuncelle();

    if (rezervasyonlar[anahtar] &&
        anahtar !== duzenlenenAnahtar) {

        formMesajGoster(
            `Çakışma engellendi! Bu saat ` +
            `${rezervasyonlar[anahtar].takim} adına dolu.`,
            "hata"
        );

        return;
    }

    if (!Number.isFinite(odeme) || odeme < 0 || odeme > ucret) {
        formMesajGoster("Ödeme tutarı geçersiz.", "hata");
        return;
    }

    const yeniVeri = { ...rezervasyonlar };
    const duzenlemeMi = duzenlenenAnahtar !== null;

    // Tarih, saat veya saha değiştiyse eski anahtarı kaldır.
    if (duzenlemeMi && duzenlenenAnahtar !== anahtar) {
        delete yeniVeri[duzenlenenAnahtar];
    }

    yeniVeri[anahtar] = {
        takim,
        telefon,
        ucret,
        odeme
    };

    if (kaydetVeYenile(yeniVeri)) {
        tarihSec.value = tarih;

        duzenlemeSifirla();

        formTarih.value = tarih;
        formSaat.value = saat;
        formSaha.value = saha;

        formUcretGuncelle();

        formMesajGoster(
            duzenlemeMi
                ? "Rezervasyon güncellendi."
                : `Kaydedildi: ${takim} · Saha ${saha} · ${saat}`,
            "basari"
        );
    }
});

// TARİH DEĞİŞTİRME

tarihSec.addEventListener("change", () => {
    if (!tarihSec.value) {
        tarihSec.value = bugunTarihi();
    }

    duzenlemeSifirla();
    formTarih.value = tarihSec.value;
    formUcretGuncelle();
    tabloyuCiz();
});

$("bugunBtn").addEventListener("click", () => {
    tarihSec.value = bugunTarihi();
    tarihSec.dispatchEvent(new Event("change"));
});

[formTarih, formSaat, formSaha, formOdeme]
    .forEach(el => {
        el.addEventListener("input", formUcretGuncelle);
    });

// ARAMA VE FİLTRE

$("arama").addEventListener("input", tabloyuCiz);
$("odemeFiltre").addEventListener("change", tabloyuCiz);

// BAŞLANGIÇ

tarihSec.value = bugunTarihi();
formTarih.value = bugunTarihi();

formUcretGuncelle();
tabloyuCiz();