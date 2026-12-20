(function () {
    'use strict';

    function formatQuestionCounter() {
        if (!window.mnTutorTopbar?.isQuiz || !/^ru(-|$)/i.test(document.documentElement.lang)) return;

        document.querySelectorAll('.quiz-qno .tutor-quiz-question-counter').forEach(function (counter) {
            var label = counter.previousElementSibling;
            var total = counter.firstElementChild?.nextSibling;
            if (!label || total?.nodeType !== Node.TEXT_NODE || !/^\s*\/\s*\d+\s*$/.test(total.data)) return;

            // Tutor обновляет номер в первом span при переходах между вопросами.
            label.textContent = 'Вопрос';
            total.data = total.data.replace(/^\s*\/\s*/, ' из ');
        });
    }

    function closeSidebar() {
        document.body.classList.remove('mn-toc-open');
        document.body.classList.remove('tutor-overflow-hidden');

        var contentWrapper = document.querySelector('.tutor-course-single-content-wrapper');
        if (contentWrapper) {
            contentWrapper.classList.remove('tutor-course-single-sidebar-open');
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        formatQuestionCounter();
        var headers = document.querySelectorAll(
            '.tutor-course-topic-single-header, .tutor-single-page-top-bar'
        );
        if (!headers.length) return;
        headers.forEach(function (header) {
            if (window.mnTutorTopbar && mnTutorTopbar.gameUrl) {
                header.querySelectorAll('a[href*="/courses/"]').forEach(function (link) {
                    link.setAttribute('href', mnTutorTopbar.gameUrl);
                    link.setAttribute('aria-label', 'Вернуться на карту');
                    link.setAttribute('title', 'На карту');
                });

                header.querySelectorAll('.tutor-icon-times').forEach(function (icon) {
                    var link = icon.closest('a');
                    if (link) link.setAttribute('href', mnTutorTopbar.gameUrl);
                });

                // В мобильной шапке Tutor может показывать стрелку «назад»
                // вместо крестика. Обе версии этой кнопки ведут на карту.
                header.querySelectorAll('.tutor-icon-previous').forEach(function (icon) {
                    var link = icon.closest('a');
                    icon.classList.remove('tutor-icon-previous');
                    icon.classList.add('tutor-icon-times');
                    if (link) {
                        link.setAttribute('href', mnTutorTopbar.gameUrl);
                        link.setAttribute('aria-label', 'Вернуться на карту');
                        link.setAttribute('title', 'На карту');
                    }
                });
            }

            var togglers = header.querySelectorAll(
                '.tutor-course-topics-sidebar-offcanvas-toggler, [tutor-course-topics-sidebar-offcanvas-toggler]'
            );
            togglers.forEach(function (btn) {
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    if (document.body.classList.contains('mn-hide-sidebar')) {
                        return;
                    }
                    document.body.classList.toggle('mn-toc-open');
                    document.body.classList.toggle('tutor-overflow-hidden');
                });
            });
        });
    });

    // Крестик для закрытия
    document.addEventListener('click', function (e) {
        if (e.target.closest('[tutor-hide-course-single-sidebar]')) {
            e.preventDefault();
            closeSidebar();
        }
    });

    // Закрытие по клику вне панели
    document.addEventListener('click', function (e) {
        if (
            document.body.classList.contains('mn-toc-open') &&
            !e.target.closest(
                '.tutor-lesson-sidebar, .tutor-course-single-sidebar-wrapper, ' +
                '.tutor-course-topics-sidebar-offcanvas-toggler, [tutor-course-topics-sidebar-offcanvas-toggler]'
            )
        ) {
            closeSidebar();
        }
    });
})();
