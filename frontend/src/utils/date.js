function pad(n) {
    return String(n).padStart(2, "0");
}

export function formatIsoDate(dateObj) {
    const year = dateObj.getFullYear();
    const month = pad(dateObj.getMonth() + 1);
    const day = pad(dateObj.getDate());
    return `${year}-${month}-${day}`;
}

export function parseIsoDate(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function getLocalToday() {
    return formatIsoDate(new Date());
}

export function shiftDate(dateStr, days) {
    const dateObj = parseIsoDate(dateStr);
    dateObj.setDate(dateObj.getDate() + days);
    return formatIsoDate(dateObj);
}

export function shiftMonth(dateStr, months) {
    const dateObj = parseIsoDate(dateStr);
    dateObj.setDate(1);
    dateObj.setMonth(dateObj.getMonth() + months);
    return formatIsoDate(dateObj);
}

export function getWeekRange(dateStr) {
    const dateObj = parseIsoDate(dateStr);
    const weekday = dateObj.getDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
    const monday = new Date(dateObj);
    monday.setDate(dateObj.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
        start: formatIsoDate(monday),
        end: formatIsoDate(sunday),
    };
}

export function getMonthRange(dateStr) {
    const dateObj = parseIsoDate(dateStr);
    const start = new Date(dateObj.getFullYear(), dateObj.getMonth(), 1);
    const end = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0);
    return {
        start: formatIsoDate(start),
        end: formatIsoDate(end),
    };
}

export function formatDisplayDate(dateStr) {
    return parseIsoDate(dateStr).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function formatShortDate(dateStr) {
    return parseIsoDate(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
}

export function formatWeekdayShort(dateStr) {
    return parseIsoDate(dateStr).toLocaleDateString("en-US", {
        weekday: "short",
    });
}

export function formatMonthTitle(dateStr) {
    return parseIsoDate(dateStr).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
    });
}
