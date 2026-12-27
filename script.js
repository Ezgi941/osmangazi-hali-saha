document.addEventListener("DOMContentLoaded", function () {

    // =========================
    // GENEL AYARLAR
    // =========================

    const STORAGE_KEY = "osmangazi_rezervasyon";

    const $ = id => document.getElementById(id);

    const slots = [
        "17:00 - 18:00",
        "18:00 - 19:00",
        "19:00 - 20:00",
        "20:00 - 21:00",
        "21:00 - 22:00",
        "22:00 - 23:00",
        "23:00 - 00:00",
        "00:00 - 01:00"
    ];

    let editId = null;
    let reservations = [];

    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        if (Array.isArray(saved)) {
            reservations = saved;
        }
    } catch (error) {
        console.error("Kayıtlar okunamadı:", error);
    }

    // =========================
    // KOYU TEMA SİSTEMİ
    // =========================

    const themeButton = $("themeToggle");

    function applyTheme(isDark) {

        document.documentElement.classList.toggle(
            "dark-theme", isDark
        );

        themeButton.textContent = isDark
            ? "☀️ Açık Tema"
            : "🌙 Koyu Tema";

        themeButton.setAttribute(
            "aria-pressed", String(isDark)
        );

    }

    applyTheme(
        document.documentElement.classList.contains(
            "dark-theme"
        )
    );

    themeButton.addEventListener("click", function () {

        const isDark =
            !document.documentElement.classList.contains(
                "dark-theme"
            );

        applyTheme(isDark);

        try {
            localStorage.setItem(
                "tema",
                isDark ? "dark" : "light"
            );
        } catch (error) {
            console.error("Tema kaydedilemedi:", error);
        }

    });

    // =========================
    // YARDIMCI FONKSİYONLAR
    // =========================

    function localDate(date) {

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }

    function today() {
        return localDate(new Date());
    }

    function formatDate(date) {

        if (!date) return "-";

        const parts = date.split("-");

        return `${parts[2]}.${parts[1]}.${parts[0]}`;

    }

    function money(amount) {

        return Number(amount || 0)
            .toLocaleString("tr-TR") + " TL";

    }

    function saveData() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(reservations)
            );

            return true;

        } catch (error) {

            alert("Kayıtlar tarayıcıya kaydedilemedi.");

            console.error(error);

            return false;

        }

    }

    function createId() {

        return Date.now().toString(36) +
            Math.random().toString(36).slice(2, 9);

    }

    function escapeHTML(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    }

    // =========================
    // FİYAT SİSTEMİ
    // =========================

    function calculatePrice(date) {

        if (!date) return 1800;

        const day = new Date(
            date + "T12:00:00"
        ).getDay();

        // Cumartesi ve Pazar
        if (day === 0 || day === 6) {
            return 2200;
        }

        // Hafta içi
        return 1800;

    }

    function updatePrice() {

        $("price").value =
            calculatePrice($("date").value);

        updatePaymentStatus();

    }

    // =========================
    // ÖDEME DURUMU
    // =========================

    function updatePaymentStatus() {

        const price = Number($("price").value);
        const deposit = Number($("deposit").value);

        if (deposit <= 0) {

            $("paymentStatus").value = "unpaid";

        } else if (deposit >= price) {

            $("paymentStatus").value = "paid";

        } else {

            $("paymentStatus").value = "partial";

        }

    }

    $("paymentStatus").addEventListener(
        "change",
        function () {

            const status = this.value;

            if (status === "paid") {

                $("deposit").value = $("price").value;

            } else if (status === "unpaid") {

                $("deposit").value = 0;

            } else {

                if (
                    Number($("deposit").value) <= 0 ||
                    Number($("deposit").value) >=
                    Number($("price").value)
                ) {

                    $("deposit").value = 0;

                    alert(
                        "Kısmi ödeme için alınan tutarı giriniz."
                    );

                    $("deposit").focus();

                }

            }

        }
    );

    $("deposit").addEventListener(
        "input", updatePaymentStatus
    );

    $("price").addEventListener(
        "input", updatePaymentStatus
    );

    // =========================
    // SAATLERİ OLUŞTUR
    // =========================

    slots.forEach(slot => {

        const option = document.createElement("option");

        option.value = slot;
        option.textContent = slot;

        $("time").appendChild(option);

    });

    $("date").value = today();
    $("calendarDate").value = today();

    updatePrice();

    $("date").addEventListener(
        "change", updatePrice
    );

    // =========================
    // ÇAKIŞMA KONTROLÜ
    // =========================

    function findBooking(date, pitch, time) {

        return reservations.find(r =>
            r.date === date &&
            String(r.pitch) === String(pitch) &&
            r.time === time
        );

    }

    // =========================
    // REZERVASYON KAYDET
    // =========================

    $("reservationForm").addEventListener(
        "submit",
        function (event) {

            event.preventDefault();

            const price = Number($("price").value);
            const deposit = Number($("deposit").value);

            const reservation = {

                id: editId || createId(),

                customerName:
                    $("customerName").value.trim(),

                phone:
                    $("phone").value.trim(),

                date:
                    $("date").value,

                pitch:
                    $("pitch").value,

                time:
                    $("time").value,

                price: price,

                deposit: deposit,

                paymentStatus:
                    $("paymentStatus").value,

                note:
                    $("note").value.trim()

            };

            if (!reservation.customerName) {

                alert("Müşteri adını giriniz.");

                return;

            }

            if (
                deposit < 0 ||
                price < 0 ||
                deposit > price
            ) {

                alert(
                    "Ödenen tutar rezervasyon ücretinden fazla olamaz."
                );

                return;

            }

            const conflict = reservations.some(r =>

                r.date === reservation.date &&

                String(r.pitch) ===
                String(reservation.pitch) &&

                r.time === reservation.time &&

                r.id !== editId

            );

            if (conflict) {

                alert(
                    "Bu saha ve saat için zaten rezervasyon var!"
                );

                return;

            }

            const previous = reservations.slice();

            if (editId) {

                reservations = reservations.map(r =>
                    r.id === editId ? reservation : r
                );

            } else {

                reservations.push(reservation);

            }

            if (!saveData()) {

                reservations = previous;

                return;

            }

            $("calendarDate").value = reservation.date;

            resetForm();

            renderAll();

            alert("Rezervasyon başarıyla kaydedildi!");

        }
    );

    // =========================
    // FORM SIFIRLA
    // =========================

    function resetForm() {

        editId = null;

        $("reservationForm").reset();

        $("date").value = $("calendarDate").value || today();

        $("formTitle").textContent =
            "➕ Yeni Rezervasyon";

        $("saveButton").textContent =
            "Rezervasyonu Kaydet";

        $("cancelEdit").hidden = true;

        updatePrice();

    }

    $("cancelEdit").addEventListener(
        "click", resetForm
    );

    // =========================
    // REZERVASYON DÜZENLE
    // =========================

    function editReservation(id) {

        const r = reservations.find(
            item => item.id === id
        );

        if (!r) return;

        editId = r.id;

        $("customerName").value = r.customerName;
        $("phone").value = r.phone;
        $("date").value = r.date;
        $("pitch").value = String(r.pitch);
        $("time").value = r.time;
        $("price").value = r.price;
        $("deposit").value = r.deposit;
        $("paymentStatus").value = r.paymentStatus;
        $("note").value = r.note || "";

        $("formTitle").textContent =
            "✏️ Rezervasyon Düzenle";

        $("saveButton").textContent =
            "Değişiklikleri Kaydet";

        $("cancelEdit").hidden = false;

        $("formTitle").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    // =========================
    // REZERVASYON SİL
    // =========================

    function deleteReservation(id) {

        const r = reservations.find(
            item => item.id === id
        );

        if (!r) return;

        const approved = confirm(
            r.customerName +
            " isimli müşterinin rezervasyonu iptal edilsin mi?"
        );

        if (!approved) return;

        const previous = reservations.slice();

        reservations = reservations.filter(
            item => item.id !== id
        );

        if (!saveData()) {

            reservations = previous;

            return;

        }

        if (editId === id) {
            resetForm();
        }

        renderAll();

    }

    // =========================
    // ÖDEME ETİKETLERİ
    // =========================

    function paymentBadge(status) {

        if (status === "paid") {

            return '<span class="badge badge-success">Ödendi</span>';

        }

        if (status === "partial") {

            return '<span class="badge badge-warning">Kısmi Ödendi</span>';

        }

        return '<span class="badge badge-danger">Ödenmedi</span>';

    }

    // =========================
    // REZERVASYON LİSTESİ
    // =========================

    function renderReservations() {

        const search = $("search").value
            .trim()
            .toLocaleLowerCase("tr-TR");

        const filter = $("filterPayment").value;

        const filtered = reservations.filter(r => {

            const name = String(r.customerName || "")
                .toLocaleLowerCase("tr-TR");

            const phone = String(r.phone || "");

            const matchesSearch =
                name.includes(search) ||
                phone.includes(search);

            const matchesPayment =
                filter === "all" ||
                r.paymentStatus === filter;

            return matchesSearch && matchesPayment;

        });

        filtered.sort((a, b) => {

            return (
                String(a.date).localeCompare(String(b.date)) ||
                slots.indexOf(a.time) - slots.indexOf(b.time)
            );

        });

        const tbody = $("reservationList");

        tbody.innerHTML = "";

        if (filtered.length === 0) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="10">
                        Rezervasyon bulunamadı.
                    </td>
                </tr>
            `;

            return;

        }

        filtered.forEach(r => {

            const tr = document.createElement("tr");

            tr.innerHTML = `

                <td>${escapeHTML(r.customerName)}</td>

                <td>${escapeHTML(r.phone)}</td>

                <td>${formatDate(r.date)}</td>

                <td>${escapeHTML(r.pitch)}. Saha</td>

                <td>${escapeHTML(r.time)}</td>

                <td>${money(r.price)}</td>

                <td>${money(r.deposit)}</td>

                <td>${paymentBadge(r.paymentStatus)}</td>

                <td>${escapeHTML(r.note || "-")}</td>

                <td>
                    <div class="action-group"></div>
                </td>

            `;

            const actions = tr.querySelector(".action-group");

            const editButton = document.createElement("button");

            editButton.type = "button";

            editButton.className = "btn-edit btn-small";

            editButton.textContent = "Düzenle";

            editButton.addEventListener("click", () => {
                editReservation(r.id);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";

            deleteButton.className = "btn-danger btn-small";

            deleteButton.textContent = "İptal";

            deleteButton.addEventListener("click", () => {
                deleteReservation(r.id);
            });

            actions.appendChild(editButton);

            actions.appendChild(deleteButton);

            tbody.appendChild(tr);

        });

    }

    // =========================
    // GÜNLÜK TAKVİM
    // =========================

    function renderCalendar() {

        const date = $("calendarDate").value;

        const tbody = $("calendarBody");

        tbody.innerHTML = "";

        slots.forEach(slot => {

            const tr = document.createElement("tr");

            const timeCell = document.createElement("td");

            timeCell.textContent = slot;

            tr.appendChild(timeCell);

            for (let pitch = 1; pitch <= 2; pitch++) {

                const td = document.createElement("td");

                const booking = findBooking(
                    date,
                    pitch,
                    slot
                );

                if (booking) {

                    const div = document.createElement("div");

                    div.className = "slot-busy";

                    div.textContent =
                        "Dolu - " + booking.customerName;

                    td.appendChild(div);

                } else {

                    const button = document.createElement("button");

                    button.type = "button";

                    button.className = "slot-free";

                    button.textContent = "Boş +";

                    button.addEventListener("click", () => {

                        resetForm();

                        $("date").value = date;

                        $("pitch").value = String(pitch);

                        $("time").value = slot;

                        updatePrice();

                        $("formTitle").scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });

                        $("customerName").focus();

                    });

                    td.appendChild(button);

                }

                tr.appendChild(td);

            }

            tbody.appendChild(tr);

        });

    }

    // =========================
    // HAFTANIN TARİHLERİ
    // =========================

    function getWeekRange(dateString) {

        const date = new Date(
            dateString + "T12:00:00"
        );

        const day = date.getDay();

        const diff = day === 0 ? -6 : 1 - day;

        const monday = new Date(date);

        monday.setDate(
            date.getDate() + diff
        );

        const sunday = new Date(monday);

        sunday.setDate(
            monday.getDate() + 6
        );

        return {
            start: localDate(monday),
            end: localDate(sunday)
        };

    }

    // =========================
    // İSTATİSTİKLER
    // =========================

    function renderStats() {

        const date = $("calendarDate").value || today();

        const week = getWeekRange(date);

        const daily = reservations.filter(
            r => r.date === date
        );

        const weekly = reservations.filter(
            r => r.date >= week.start &&
                 r.date <= week.end
        );

        const dailyRevenue = daily.reduce(
            (sum, r) => sum + Number(r.price || 0),
            0
        );

        const weeklyRevenue = weekly.reduce(
            (sum, r) => sum + Number(r.price || 0),
            0
        );

        const collected = daily.reduce(
            (sum, r) => sum + Number(r.deposit || 0),
            0
        );

        const remaining = dailyRevenue - collected;

        // 2 saha x 8 saat = 16 rezervasyon

        const capacity = 2 * slots.length;

        const occupancy = Math.round(
            daily.length / capacity * 100
        );

        $("dailyCount").textContent =
            daily.length + " / " + capacity;

        $("dailyRevenue").textContent =
            money(dailyRevenue);

        $("weeklyRevenue").textContent =
            money(weeklyRevenue);

        $("occupancy").textContent =
            "%" + occupancy;

        $("collected").textContent =
            money(collected);

        $("remaining").textContent =
            money(remaining);

    }

    // =========================
    // BUGÜN BUTONU
    // =========================

    $("todayButton").addEventListener(
        "click",
        function () {

            $("calendarDate").value = today();

            $("date").value = today();

            updatePrice();

            renderAll();

        }
    );

    $("calendarDate").addEventListener(
        "change",
        function () {

            if (!this.value) {
                this.value = today();
            }

            renderAll();

        }
    );

    // =========================
    // ARAMA VE FİLTRE
    // =========================

    $("search").addEventListener(
        "input", renderReservations
    );

    $("filterPayment").addEventListener(
        "change", renderReservations
    );

    // =========================
    // TÜM SİSTEMİ GÜNCELLE
    // =========================

    function renderAll() {

        renderCalendar();

        renderReservations();

        renderStats();

    }

    renderAll();

});