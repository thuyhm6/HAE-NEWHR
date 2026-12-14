import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';

import { SyLanguageName } from './sy-language-names.service';

/**
 * Khối nhập tên đa ngôn ngữ - thay taglib <ait:SyLanguage/> của dự án cũ:
 * mỗi ngôn ngữ đang hoạt động là một dòng "{DESCRIPTION} Name" bắt buộc nhập.
 * Dữ liệu nạp bằng SyLanguageNamesService.getLanguageNames(no).
 */
@Component({
  selector: 'app-sy-language-names',
  standalone: true,
  imports: [FormsModule, NzFormModule, NzInputModule],
  template: `
    @for (item of names(); track item.language; let i = $index) {
      <nz-form-item>
        <nz-form-label [nzSpan]="labelSpan()" nzRequired>{{ item.description || item.language }} Name</nz-form-label>
        <nz-form-control [nzSpan]="24 - labelSpan()">
          <input
            nz-input
            [id]="idPrefix() + '-name-' + item.language"
            [name]="idPrefix() + 'Name' + item.language"
            [ngModel]="item.content ?? ''"
            (ngModelChange)="update(i, $event)"
            [disabled]="disabled()"
          />
        </nz-form-control>
      </nz-form-item>
    }
  `,
})
export class SyLanguageNamesComponent {
  /** Danh sách tên (two-way: [(names)]). */
  readonly names = model<SyLanguageName[]>([]);
  /** Tiền tố id phần tử theo màn hình cha (quy ước id không trùng). */
  readonly idPrefix = input('sln');
  readonly labelSpan = input(8);
  readonly disabled = input(false);

  protected update(index: number, value: string): void {
    this.names.update((list) => list.map((n, i) => (i === index ? { ...n, content: value } : n)));
  }
}
