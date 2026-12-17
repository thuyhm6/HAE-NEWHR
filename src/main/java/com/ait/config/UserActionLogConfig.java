package com.ait.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.ait.interceptor.UserActionLogInterceptor;

/** Đăng ký interceptor ghi nhật ký thao tác người dùng (xem UserActionLogInterceptor). */
@Configuration
public class UserActionLogConfig implements WebMvcConfigurer {

    @Autowired
    private UserActionLogInterceptor userActionLogInterceptor;

    @Override
    public void addInterceptors(@NonNull InterceptorRegistry registry) {
        registry.addInterceptor(userActionLogInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns("/ng/**", "/assets/**", "/static/**", "/webjars/**", "/favicon.ico",
                        "/actuator/**", "/error/**");
    }
}
