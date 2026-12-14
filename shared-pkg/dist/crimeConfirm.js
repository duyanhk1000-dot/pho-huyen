"use strict";
// Crime confirmation (user order 2026-12-05 "Thêm 1 lần cảnh báo, hỏi xác
// nhận lại với các hành độ vi phạm đề phòng lỡ bấm sai"): one warning +
// confirmation before a crime action, so an accidental tap cannot commit
// it. Client-side only — the server still enforces the consequences
// (fines, arrest, jail, wanted, grudge); this is a UX guard, not a rule
// change. Pure + testable: the caller injects the confirm function (the
// client passes `window.confirm`); tests stub it. Cancelling must send
// NOTHING — every call site returns early on false.
Object.defineProperty(exports, "__esModule", { value: true });
exports.CRIME_WARNINGS = void 0;
exports.confirmCrime = confirmCrime;
/** One Vietnamese warning per crime: names the act AND its consequence. */
exports.CRIME_WARNINGS = {
    pickpocket: 'Móc túi là hành vi phạm pháp. Nếu bị phát hiện, mức truy nã của bạn sẽ tăng, có thể bị công an bắt, phạt tiền hoặc đi tù; nạn nhân là người quen sẽ thù bạn 3 ngày. Bạn có chắc muốn móc túi không?',
    fight: 'Đánh nhau nơi công cộng là hành vi vi phạm. Nếu công an ở gần, mức truy nã sẽ tăng; thua còn mất tiền và sức khỏe. Bạn có chắc muốn đánh nhau không?',
    stealPet: 'Trộm thú cưng là hành vi phạm pháp. Mức truy nã sẽ tăng 2 nếu thành công, 1 nếu bị phát hiện. Bạn có chắc muốn bắt trộm thú cưng không?',
    stealVehicle: 'Trộm xe máy là hành vi phạm pháp nghiêm trọng. Dù thành công hay thất bại, mức truy nã sẽ tăng lên 6 — rất dễ bị công an bắt, phạt nặng hoặc đi tù. Bạn có chắc muốn phá khóa trộm xe không?',
    sellStolen: 'Giao hàng trộm cho Cậu Ba là tiêu thụ tài sản trộm cắp. Cảnh sát có thể truy bắt bạn khi đang bị truy nã. Bạn có chắc muốn giao hàng không?',
};
/**
 * Ask once before a crime action. Returns true only if the player
 * confirmed. The caller must send NOTHING when this returns false — and
 * for the progress-bar crimes (pickpocket / stealPet) must not start the
 * bar either.
 */
function confirmCrime(action, confirmFn) {
    return confirmFn(exports.CRIME_WARNINGS[action]);
}
//# sourceMappingURL=crimeConfirm.js.map