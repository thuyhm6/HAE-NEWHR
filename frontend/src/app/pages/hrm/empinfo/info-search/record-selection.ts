import { computed, signal } from '@angular/core';

/**
 * Trạng thái tick chọn dòng (checkbox) theo recordNo cho các bảng tra cứu /hrm/empinfo/*Search.
 * Ngoại ngữ có thể có nhiều dòng cùng recordNo (mỗi file 1 dòng) -> chọn theo recordNo, không theo dòng.
 */
export class RecordSelection {
  private readonly checked = signal<ReadonlySet<string>>(new Set());

  /** @param rows danh sách đang hiển thị (sau Lọc nhanh) - "chọn tất cả" áp dụng trên danh sách này. */
  constructor(private readonly rows: () => { recordNo?: string }[]) {}

  readonly ids = computed(() => [...this.checked()]);
  readonly count = computed(() => this.checked().size);

  private readonly visibleIds = computed(() => {
    const set = new Set<string>();
    for (const r of this.rows()) if (r.recordNo) set.add(r.recordNo);
    return set;
  });

  readonly allChecked = computed(() => {
    const visible = this.visibleIds();
    if (!visible.size) return false;
    const checked = this.checked();
    for (const id of visible) if (!checked.has(id)) return false;
    return true;
  });

  readonly indeterminate = computed(() => !this.allChecked() && [...this.visibleIds()].some((id) => this.checked().has(id)));

  isChecked(recordNo: string | undefined): boolean {
    return !!recordNo && this.checked().has(recordNo);
  }

  toggle(recordNo: string | undefined, value: boolean): void {
    if (!recordNo) return;
    this.checked.update((s) => {
      const next = new Set(s);
      if (value) next.add(recordNo);
      else next.delete(recordNo);
      return next;
    });
  }

  toggleAll(value: boolean): void {
    this.checked.update((s) => {
      const next = new Set(s);
      for (const id of this.visibleIds()) {
        if (value) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  clear(): void {
    this.checked.set(new Set());
  }
}
