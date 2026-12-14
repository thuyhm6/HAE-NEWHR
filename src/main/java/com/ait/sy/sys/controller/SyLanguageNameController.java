package com.ait.sy.sys.controller;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import com.ait.sy.sys.service.SyLanguageNameService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.List;

/**
 * API dùng chung cho khối nhập tên đa ngôn ngữ (thay taglib &lt;ait:SyLanguage/&gt;).
 * Frontend: shared/sy-language-names.
 */
@Controller
public class SyLanguageNameController {

    @Autowired
    private SyLanguageNameService languageNameService;

    @GetMapping("/api/sy/languageNames")
    @ResponseBody
    public ResponseEntity<List<SyLanguageNameDto>> getLanguageNames(@RequestParam(required = false) String no) {
        return ResponseEntity.ok(languageNameService.getLanguageNames(no));
    }
}
