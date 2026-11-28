export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function toDateInputValue(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayInputValue() {
  return toDateInputValue(new Date());
}

export function calculateAgeLabel(dateOfBirth) {
  if (!dateOfBirth) return '—';
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return '—';

  const today = new Date();
  let years = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    years -= 1;
  }

  if (years < 0) return '—';
  if (years === 0) {
    let months =
      (today.getFullYear() - dob.getFullYear()) * 12 +
      (today.getMonth() - dob.getMonth());
    if (today.getDate() < dob.getDate()) months -= 1;
    const safeMonths = Math.max(0, months);
    return `${safeMonths} شهر`;
  }
  if (years === 1) return 'سنة واحدة';
  if (years === 2) return 'سنتان';
  if (years >= 3 && years <= 10) return `${years} سنوات`;
  return `${years} سنة`;
}

export function translateTerm(term) {
  if (term === 'Term 1') return 'الفصل الدراسي الأول';
  if (term === 'Term 2') return 'الفصل الدراسي الثاني';
  return term || '—';
}

export function getGradeRating(percentage) {
  if (percentage >= 90) {
    return { label: 'ممتاز', variant: 'success' };
  }
  if (percentage >= 80) {
    return { label: 'جيد جداً', variant: 'info' };
  }
  if (percentage >= 70) {
    return { label: 'جيد', variant: 'primary' };
  }
  if (percentage >= 60) {
    return { label: 'مقبول', variant: 'warning' };
  }
  return { label: 'يحتاج متابعة', variant: 'danger' };
}

/**
 * Calculates grade totals, percentage (0-100), and Arabic rating.
 * Backend Grade schema stores each subject in [0, 10] (total max 40),
 * so we also compute the equivalent score out of 400.
 */
export function computeGradeSummary(subjects = {}) {
  const math = Number(subjects.math) || 0;
  const science = Number(subjects.science) || 0;
  const arabic = Number(subjects.arabic) || 0;
  const english = Number(subjects.english) || 0;

  const rawTotal = math + science + arabic + english;
  const usesHundredScale =
    math > 10 || science > 10 || arabic > 10 || english > 10;

  const maxTotal = usesHundredScale ? 400 : 40;
  const totalOutOf400 = usesHundredScale ? rawTotal : rawTotal * 10;
  const percentage = maxTotal > 0 ? Number(((rawTotal / maxTotal) * 100).toFixed(1)) : 0;
  const rating = getGradeRating(percentage);

  return {
    math,
    science,
    arabic,
    english,
    rawTotal,
    maxTotal,
    totalOutOf400: Number(totalOutOf400.toFixed(1)),
    percentage,
    rating,
    usesHundredScale,
  };
}
