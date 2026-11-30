-- ============================================================
-- Soniya Dhull Portfolio - Seed Data (idempotent)
-- Run AFTER setup.sql in Supabase SQL Editor
-- Extracts current content from index.html
-- ============================================================

-- ============================================================
-- 1. site_settings (hero, about, contact, footer, goals)
-- ============================================================
insert into public.site_settings (key, value) values
('hero', jsonb_build_object(
    'iam', 'I am',
    'firstName', 'Soniya',
    'lastName', 'Dhull',
    'headline', 'Aspiring Digital Marketer | AI Enthusiast | Creative Developer',
    'rotatingPhrases', '["exploring AI tools", "building websites", "making games", "creating digital content", "learning digital marketing"]',
    'intro', 'A BA student and digital marketing learner who loves turning curiosity into creative digital projects, from websites and games to AI-powered videos and campaigns.',
    'quote', 'Curiosity today, creativity tomorrow.',
    'sideCards', '[{"icon": "i-grad", "title": "BA, 2nd Year", "subtitle": "Pursuing"}, {"icon": "i-sparkles", "title": "Digital Marketing with AI", "subtitle": "Currently learning"}]',
    'marqueeWords', '["Digital Marketing", "SEO", "Social Media", "Content Creation", "Prompt Engineering", "Web Development", "Game Development", "Graphic Design", "Video Editing"]'
)),
('about', jsonb_build_object(
    'heading', 'About Me',
    'rotatingWords', '["learner", "creator", "explorer", "website builder", "future digital marketer"]',
    'paragraphs', '["Hi, I''m Soniya Dhull. I''m pursuing my BA (2nd Year) while also learning Digital Marketing with AI.", "I enjoy learning new technologies, exploring AI tools and creating digital projects that bring ideas to life. My interests meet where creativity and technology overlap: website development, digital marketing, content creation and artificial intelligence."]',
    'tags', '["BA 2nd Year", "Digital Marketing with AI", "AI Explorer"]',
    'scriptLine', 'Always learning, always creating.'
)),
('contact', jsonb_build_object(
    'email', 'soniyadhull27@gmail.com',
    'linkedin', 'https://www.linkedin.com/in/soniya-dhull-9373a743a',
    'github', 'https://github.com/soniyadhull',
    'extraLinks', '[]'
)),
('footer', jsonb_build_object(
    'text', 'Thank you for visiting ♥'
)),
('goals', jsonb_build_object(
    'icon', 'i-target',
    'heading', 'My Goals',
    'paragraphs', '["My ambition is to build a career in Digital Marketing, AI and creative technology: growing into a skilled digital marketer who uses AI and creativity to build meaningful brands, engaging content and useful digital experiences.", "I''m committed to learning something new every day and turning what I learn into real projects."]',
    'scriptLine', 'Dream. Learn. Create.'
))
on conflict (key) do update set
    value = excluded.value,
    updated_at = now();

-- ============================================================
-- 2. nav_links (7 links in order)
-- ============================================================
insert into public.nav_links (label, href, visible, sort_order) values
('Home', '#home', true, 1),
('About', '#about', true, 2),
('Skills', '#skills', true, 3),
('Projects', '#projects', true, 4),
('Education', '#education', true, 5),
('Tools', '#tools', true, 6),
('Contact', '#contact', true, 7)
on conflict do nothing;

-- ============================================================
-- 3. skills (11 skills with icon names)
-- ============================================================
insert into public.skills (name, icon, visible, sort_order) values
('Digital Marketing', 'i-megaphone', true, 1),
('SEO', 'i-search', true, 2),
('Social Media Marketing', 'i-share', true, 3),
('Content Creation', 'i-pen', true, 4),
('Prompt Engineering', 'i-terminal', true, 5),
('AI Tools', 'i-cpu', true, 6),
('Website Development', 'i-code', true, 7),
('Game Development', 'i-gamepad', true, 8),
('Graphic Designing', 'i-layers', true, 9),
('Video Editing', 'i-film', true, 10),
('Creative Thinking', 'i-bulb', true, 11)
on conflict do nothing;

-- ============================================================
-- 4. tools (8 AI & Digital Tools with base64 logos)
-- ============================================================
insert into public.tools (name, subtitle, logo_url, visible, sort_order) values
('ChatGPT', 'AI Chat', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHgAAAgICAwEBAAAAAAAAAAAAAAkICgYHAQQFAgP/xABREAABAwMCAwYBBwUMCAQHAAABAgMEAAUGBxEIEiEJEzFBUWEiFDJCUmJxgRUjcpGhMzQ4c3R2gpKisbK0JCU1NkNjs8EWF2TxGERmdYOT0f/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwBqdFFFAUUUUBRRRQFFFceFBzXBIHjUXuKntCdNeGAP2mRIVlGaJTunH7W4nmZPl8odPwsjz2O6j5J86VprZ2oWt+rsiQxBvwwWyrJCIGOAtOcvouQd3FHbx2KR7UD3rnf7bZWwu4XCLAQfpSn0tD+0RWPxtYMDmyBHj5rjr76jsGmrtHUon02C96rNX3KLvk8tUq8XSbdZKjuXp0lb6yfUlZJrzOY7+A/VQWn4dwjXBhL0WQ1JZV1DjKwtJ/EdK/cEHw61WAwzVLL9O5aJOMZPeMffQd0rts5xj9iSAfxFTP0C7XrVLAJMaBnrEfUGxpISt50JjXFCd/FLqRyr29Fp3P1hQOxorUnD1xSaecTeNm64TekyZDKQZtqkjupsInwDjfp6KTuk+RrbdAUUUUBRRRQFFFFAUUUUBRRRQFFFFAUUUUBRRRQFLi7RztGn9KJU7TDTGchGWhBbu99aIV+TNx+4s+Xf7Hqr/h+A+L5sge0C4pk8L+hsqbbHkjMb4pVusiD17twp3ckEejSTv7qKB5mq/k6bJus96VKeclSpDinXXnVFS3FqJKlKJ6kkkkn3oOJs6TdJj0qU85KkvLLjrzqyta1E7lSlHqST4k1v/hy4EdWOJgNTcdsYtmOKVsrILyox4Z9e7OxU6f0AR6kVKTs5Ozhh6lWyDqhqlAU5jbig7ZsfeBSLgAekh8ePc7j4UfT8T8OwU3aDBjW2IzFiMNRYzKA20yygIQ2kDYJSkdAAPIUC39PexPwm3xml5pnd6vMop+NuzstQ2gfYrDij+ytiyex60EeiqabOUx3CNg+i7JKgfXYtkfsqcVFArHVPsTI5jPyNO9QHUyBuW4GSRgUq9B37XUfeUGl7a58M+ovDpfk2zOsckWnvTtGmpIdiSf4p5PwqO30eih5gVZXrHNQNPMb1SxOfjWV2iLe7HORyPw5SOZKvQg+KVDxChsQeoNBWk0z1PybR7M7dlOJXZ+zXuA5ztSWD4jzQoeC0K8Ck7gjxp8fA7xqWXi2wVZfQxac5tSEi7WhtR5Sk9BIZ36lpR6bdSg/CfIlRHHhws2vha1gXZLHkUW9WOe2ZcSOZCFzoKdxuzJQOoI3HKsgc467bg1pDTvU3KdJskav+I32dj94bbWymZAd7twIWNlJ9CD6HzAPiBQWgOb7/ANVfDbyHU7oUFjcjdJ3G/wCFVjcm1mz3NJS5N+zXIby+o7lyddH3T/aVXhRMqvMFfNHu06OrffmakuJO/wCBoLSW4/8Aeuarkaccbet+lbzRsWpN+MdtQIh3GSZscj07t7mAH3bVOvh67ZtqQ/GtOsGOJjBRCTkNgSShP2nYyiTt6ltR/RoGmUVj+CZ/jmpuMw8hxW8w79ZZad2ZsF0ONq9R7KHmk7EeYrIKAooooCiii... (truncated for brevity)', true, 1),
('Claude', 'AI Assistant', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHQABAAEFAQEBAAAAAAAAAAAAAAgBAgYHCQUEA//EAEYQAAECBAMGAgcFBQcDBQEAAAECAwAEBREGByEIEjFBUWETcRQiMkKBkaEVUmKxwRYjU3KCJDNDY5LC8HOy0TRUZKLS4f/EABwBAAIDAQEBAQAAAAAAAAAAAAAGBAUHAwIIAf/EADgRAAEDAwAHBgYBAwQDAAAAAAEAAgMEBREGEiExQVFxFCJhgaHBEzKRsdHw4RUjQjNSYnKSovH/2gAMAwEAAhEDEQA/AOqcIQgQkIQgQkIQgQqXj81TLSXNwuIC/ulQv8o1NtBZujLzDxkKe9bEFQSUsW4sN8FOn8k9/KIYPTsxMzKph6YedmFkqU644pS1HqTe8L9dd2Ucnwmt1jx27k72bRaa7QGoc/Ubw2Zz6jYull4rEHcm86KxgfEklLztRmJqgTDiWZiXmXC4Gkk28RBNykg6m2hF4m+0sLQCDcciOcTqGuZXMLmjBG8KnvNmms0wilOQ4ZBHH+VfCEIslQJCEeBjXGdNwJh+YrFUdLUsyLBKRdbij7KEjmT/AP2PLnBgLnHYvbGOkcGMGSdwXvwiKDW1/WBiFbztFlVUYndEqlZD6U39rxOBV2taJKYPxZT8bUCUq9LdLspMJuN4WUgjRSVDkoHQiIVPWwVRIidkhWldaqu3hrqhuAfPy6r24QhE9VCQhCBCQhCBCQhCBCQhCBCQhCBCQhCBCQhCBChltYSDkrmol9QO5MyDKkE/hKkmNMxMPajy5dxXhRutyLZcn6OFLWhIuXGDqsDumwV84h5+UZnd4XRVbidztoX0LotWMq7ZG1p7zO6fLd6YTQ3BFwYnBs647/bPLmTbfd8So020lMXOpCR6ivim3yMQfjbGzXjn9kcxGZN9zckKukSrlzoly92lfO6f6o9Wiq7PUgE7HbD7LxpVbu329zmDvx94e4+n2U2gbxWLUezF0aUvn1WqNoihte4kdmsT0ihpWfRpWW9KWjkXFkgH4JT9TEr1cLxCHaUnfTc4KwL3DDbDFulmwfzUYo7w8tpSBxITforCJbiHEfKCfsPdaviV+x468vCNdQsksInx4Y5Alsb36RFCJnbK9K+z8qpd8psqemnpi/UX3B/2xQWYE1QPIFO2lbwy3ap4uH59luKEIodBD2saVYR51brsjh2lzFRqc23JScunfcedNkpH69hxMaBq+2VTmJ1aKdh2anJVKrB9+YSyVjqE2NvjESergpsCV2Mqzo7ZWXDPZoy7G/l9TsUj4RguWGblGzTprr9OU5LzcvYTEi/bxGr8DpoUnkRGdR3jkZK0PYcgqFNBJTyGKZuq4bwUhCEdFxSEIQISEIodBAhVi0qsI+CuVyUw7SZqpVCYRLSUs2XXXV8EpH/OERHxXtWYrn6285QzL0ymJVZll2XS44tPVZPM9Bwiuq66Gjx8Q7TwCvLXZay7l3ZhsbvJ2DopkcRpFYi9gDa6mDONSuLZFkS6yEmoSCSC33W2Sbjuk/CJK06qS1XkmJySmGpqVeSFtvNK3krHUGOlLWQ1gJhOccOK5XG1VdreGVTMZ3HgfP23r6HWkupUlQuDoQeBiC+e+WisuMavIlm92jz+9MSRHBAv67f9JPyIidSdQ... (truncated)', true, 2),
('Gemini', 'AI Model', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHQABAAEEAwEAAAAAAAAAAAAAAAIBAwcIBAUGCf/EAD8QAAEDAgQDBgMEBwgDAAAAAAEAAgMEEQUGITEHEkEIEyJRYXEUMoFigpGhFRYjQlKywSQlM0NjcnOSU7Hw/8QAHAEBAAEFAQEAAAAAAAAAAAAAAAcBAgQFBgMI/8QAMxEAAgEDAQYEBAYCAwAAAAAAAAECAwQRBQYSITFBURMicaFhgZHBFDKx0eHwFVIjQvH/2gAMAwEAAhEDEQA/APqmiKCFGTRQRCmSaKCIMk0UEQZJooIhXJNFBdbmXG4Mt5exLFKggQ0VPJUPuejWk/0VrkkssuhFzkoxXFnaXCqvmyOMOcW5q/WU5gr/ANI9533d9+7uuW9+67u/LyW8NrfmvojlzGocwYDh2JwEGGsp46hljfRzQf6rXWd/C93txYwdZr2zdzs+qTryUlNdOjXNHaorTt1JbI5HJNFBFUpkmigiDJNFBEGSaKCIMk0RELgoKaghRhERC0IiIAiIgCIiowVAusFdrvODcv8AC9+Fsk5avGp20waN+6b45D7WAH3lnTmDdT12Whfajz63OvFGppqeTnw/BWmhiIOjpL3ld/2s37q1OpV/Bt5Y5vgjuNjtN/yGrUt5eWn538uXvgw69xEi3l7I+b25h4Ww4bI/mqsGmdSOB37s+OM+1iR91aMOBL9NVmzsq55/VDiTDQ1D+Sgxpgo33OjZb3id+N2/eWg0jNKpnvwJe23t1f6dJL80PMvlz9sm9Tt1Vuyje/VVB1Xao+aSSIiqAiIgCIiAIiICaIiF4UFNQQowiIhaEREARFQmyAqqDX2VBqj5BE0kkAAXJJsArMlUeA46cR2cNOH2IYjHIG4lKPhaBh6zuBsfZou4+y+dz3ueS973SPcSXPdqXEm5J9SdVlftE8U3cTc7vbRzd5geGc1PRhvyym/jm+8RYfZA81ink5thouNvqv4qvux/LE+i9ldOWjad4tVYqVOL+C6L7+rKRs5jcrsKUSRSMfG90UjSHNe02LXA3BHqDYq3BBe112UFPpst1p9o8oxNW1BYayb98G8/R8RsiYfibnD45je4rWDds7RZ30do4e69uRZaUdn3iSeHub2w1cvJguJcsNSXfLE/9yX6E2PofRbrtcHtuDcHyXQ16MqLWeTIIuYRhVkocioKqojQqV7LwRihERVAREQBERATREQvCgpqCFGERELQiIgCiBcoTdS2VjZUo4gNPotc+1Rxk/QOGyZOweoIxKtjvXTRnWngcPkv0e8fg33C93xx40UvDDAzDTGKpzBWMIpKZxuGDbvZB0aOg/eOnmtG8QqanFa6orayZ9XWVEhlmnldd0jybklaPULzcXg035n7IkTZbRFcVFfXS/448k+r/Ze7Os5D5WCuRQ8x2XIbBfpZcuGntZY9lZuTRIOpaollJkaensue2MNCi1oaNldYpF0+yfDgRHqmq5zxKtYLai4K2t7OHFgY/hrMsYrPfE6OP+yyyHWohH7v+5v5ix6Faq845Vfw/FKnCq+nrKSd9NV07xLFLGbFjhsQusq6XG7oeG+D6MjavqLhV3+fc+i1g4XS9isccGuMFHxMwYxyGOnxulaBV0oNr+UjPNh/I6eSyQQo5r0al... (truncated)', true, 3),
('Google AI Studio', 'AI Platform', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHQAAAQMFAQAAAAAAAAAAAAAAAAEDBAIFBgcICf/EADsQAAEDAgQEBAUCAwcFAAAAAAEAAgMEEQUGITEHEkFRCBNhcRQiMoGRFyNCUlYVJTZGU2KhM0OCwdH/xAAcAQABBQEBAQAAAAAAAAAAAAAGAAMEBQcBAgj/xAAyEQABBAIBAwMDAgQHAQAAAAABAAIDBAURIQYSMSJBURNCYRZxBxRSkRUjMjOhsdHh/9oADAMBAAIRAxEAPwD1TQhCSSS47ouFQNyqJNwS4NskuEkJ64tukEjSbBwWM5ozvg2TaR9XildHTRgE/M7e3YLnvPXjVw6hldT5eoTiDyNJH6NC4SAqa5mKdIf5rxv4XVQkaf4h+UeY3uPyvPfFvFJn3FaqSaDEGYdE4ACna0fL91ZJuP3ECRxc7MElvQJ5kZf4QlJ1xQY7tDSV6R87e4/KOdvcflebP6959/qCX8I/XzPo/wAwS/hT48fLJ4XB1xSP2Fek3mN7j8o8xvcLzZ/XjPztswyj7Jf11z//AFFL+FZx4GZ433Bev1rUPhhXpLzt7j8o8xvcLzZ/XbP/APUM/wDwqTx34gA/4hl+4U1nS1l/hwTg6yqn7CvSgyNHUflHmN/mH5Xmw3jvxAv/AIhlHqQl/XfP/wDUkn4CkjpC2fuC9jrCsfsK9JvMb3CPMb3H5Xm1+u/EPpmWVIeO/EMf5llP2UgdE3T94Tn6sr/0Fek3mN7j8o8xvcLzY/XfiEf8ySfhH66cQ/6ll/C9foe9/WEv1ZX/AKCvSfzG/wAw/KDI0DUgLzaZx24gt1GZnF3ZwWVZT8WOdMvVMYxOoZi0A+pjm2uO901P0VkImlwcDpPx9U1XuALSF34XAC5It3QCD1WsuFfGzAeKNCyWhqGx1zW/uUrzq0rTToOqBJ4Ja0hilbohFsMzJ2CRh2CnEIQmE+hCFSXgdUklHMlnvu+wH8Nv+VpHjl4j8O4dMOGULm1eNSNdysbqIvVyk+InjZHw4y++no7vxeqBZC1ov5f+4rhOvq58Xrqiqrp3z1cx55ZHG9yegKhTT9p0EAdQZ11VhhrHlXDN2dMbz1XPrcYrpalznXEV7Mb6WVlaOTZoHpZPC/LycoawbNBvdHlnsuxHvWH2pZZ3d0jtlM8gNzZKG9k6GJeS2qKabN6UVkf4TXL7pLHuU9ZJyo1pQqU2Ipto9SlI03P5VRFvVG6Lq8AOjpTWMcOFRZKDYblLyFIWlEUMOvAUtod8JCbixNwksOwVXKixVkyIp4b+Eiqad0nKUDRSREF67Gqq59Pwi/okuEqc+mAu9jVS881wQLFUsZyNLW7Xvrqqnbqk30A2Oh9uq9doK9ANHnwrjlrM+IZMx2PE8OndTVMfzc0ezvcdV6KcH+IsHEbJ1FicUgdMWNbN0s62q82yA2/KOYN0bzdfddI+CvNL6XH8Vy8+T9qYCaNnbus16xxcdqobkbdPZ5/ZGPTd2WKf6cjtg+Au0kIQsGWtoVmx3GIcBwqrrag/t0zDI/2CvK568XecRl/ITsPie5s+IPEbeV1iRfVMzSfSYXKDcm+hEXrkziPnis4gZ0rsWne50TpHMp4jsGA6GyxxsYaOXsb390Mi5LAfw6Ap+OPdDjZTI7lY... (truncated)', true, 4),
('Google Flow', 'Video AI', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHgABAAAGAwEAAAAAAAAAAAAAAAUGBwgJCgECBAP/xABTEAABAwIDAwUIDggDBQkAAAABAAIDBAUGBxESITEIE1FxkQkyQVJhgaGxFBYiIzM0QkVicpS0wdEVOHN2gpKysyRTVSUoQ3XSN0RGg4STo/Dx/8QAGwEBAAIDAQEAAAAAAAAAAAAAAAQFAQIDBgf/xAAjEQEAAgICAQQDAQAAAAAAAAAAAQIDBAURMRITIUEGMlEi/9oADAMBAAIRAxEAPwDKkToNTwXXnWeO3tSX4J/UVD0EQ51njt7U51njt7VD+Kh98xBbcM22W4XWtgt9FECXTzu0b1DpPkG9BMHOs8dvanOs8dvarJc7O6T4My7fNT2ZkdbM3d7Iq3bId9WMb+0hWeY+7rDjC7yystdTUU8TtzRSsbCNOzVBmf2gPCvk+rhj76VjetwC1+b9y/Mxb0521cKo6k/C1cjvxUp1fK+x7VOJdWDU9Mjj+KDYrferew6OrqZp6DM0fiuntgtY+caT/wB9n5rXHl5UmN5d5q49T5CV5XcpXGThp7Ji/lQbIPtitQ+cqP7Qz81x7ZLT/qlF9oZ+a1un8o3F8h1dURE/VXxdygcVvB1nh3/QQbJRxNZx860X2ln5rg4osw43ahH/AKln5rWvfnpiZ491LCf4F55M58Qy99JEdfoINlf22WQfPFB9qj/Nce22xn55t/2qP81rQvzYvko0L4vO1eZ2ZV3edSYtfqBBs1R4ns8p0ZdaF56G1LD+K9kddTzac3PE/XhsvBWsGcwLr/mNH1RovpDmRfIHB0VbUROHAx1EjT6HINn7aA//ABdedZrptt161rTWPlGZiYbe11rxpiK3OB1HsW7ztA823oqy4E7prn1giRjfbrJf6Zv/AHfEFLHVtcOja0a8de0gz6c6zx29qc6zx29qxqZEd2Hw1iSpp7dmhh52GJXkN/TNmLqmkHlkiPvjB5W7fUsgmE8XWXHeH6K+4du1He7PWM24K6gmbLDIPI4eHpHEeFBM/Os8dvanOs8dvaoeiCJouBwCIOsvwT+oqHqIS/BP6ipcxLiGiwpYK673GXmaKjiMsjvCQOAHlJ3AdJQSxm/nBY8msKzXe8TN5wtd7HpdrR0zgPQB4SsNXKs5duJc1r7U0tvrSymjcWMMZ2Yom9DG8B18Svjy6OVZdc18cXC301UY6VrjG5sTzsxxjvYx1evVWgE6klB9624VFxqHz1U0k8rjqXyOJJXnJ1REBERAREQEREBERAREQEREBERB2ZI5hBaSFXPkx8rnHHJixWyvw3Xma0zvDrhYqt7jR1rfDtNHeP04SN3jw6jcqFLlhIO5BsicnflEYT5S2XtNirCtS4DUQ11tqCPZNBUaamKQDta4bnDePCBVAcFry8j7lP3rkw5sUOIqV0tXZZtmlvNsa7dWUhO8AcOcZvcw+A7uDitgfDGJbbjHDtsvtnq46+0XKmjq6SqiOrZYnt2muHWDw83gQTKOARBwCIOsvwb+oqxjumOeDsv8umWKlmDJp4zUzBrt7jvEbfW7sV88o1jcBxIIWE3uqePnX/NWroI5dqKKpMIaD8mMbI9IKCxOurJLhVy1Mzi+aVxe9x4klfBEQEREBERAREQEXOmvg... (truncated)', true, 5),
('CapCut', 'Video Editor', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHgABAAIBBQEBAAAAAAAAAAAAAAgJCgEDBAUHBgL/xABREAABAwIDBAUGCwMIBwkAAAABAAIDBAUGBxEIEiExCVFSYZETFhlBlNEUIjJVVldxgaPS0xUjYhczQkVydrG0JDd1gqGzwThHU2Nzg4SSpP/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC1NERAREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQEWhOi4VZfbdb5PJ1VfTU8nPdlmaw+BKDnIuq867Mf62ofao/ennVZvnah9pj96DtUXVedVm+dqH2mP3p51Wb52ofaY/eg7VF1XnVZvnah9pj96edVm+dqH2mP3oO1RdV51Wb52ofaY/ennVZvnah9pj96DtUXVedVm+dqH2mP3p51Wb52ofaY/eg7VF1XnVZvnah9pj96edVm+dqH2mP3oO1RdV51Wb52ofaY/euTR3mguLy2lrKepc0akQyteQPuKDmItAdVqgIiICItOSDVERAXnOfufWFNnHLevxli+rdBQU5EcNPCA6erndruQxN1Grjoe4AEkgAr0UnQEqi3pWNoOrzZ2jq7ClLVOOG8Ga26CFrviPqyAamUjr3tIx3R95QfObR/ST5u573Sup7fe6nBGFHuIgs9jmMLzH6vLTt0fI46cdCG89G6KKdTXVNbM6aoqJZ5XHV0kjy5xPeStlANeSDXfd2j4pvu7R8U3Hdk+CbjuyfBA33do+Kb7u0fFNx3ZPgm47snwQN93aPim+7tHxTcd2T4JuO7J8EDfd2j4pvu7R8U3Hdk+CbjuyfBA33do+Kb7u0fFNx3ZPgm47snwQN93aPim+7tHxTcd2T4JuO7J8EDfd2j4rl2y819lrYqy31tTQ1UTg6OemmdG9hHIhzSCCuJuO7J8FoQRzQTv2TelUx9lNd6Cy5j1lVjrBZIifPUuD7nRt5b8cp4ygetkhJPqcFc7gnG1kzGwpa8S4buUF2slzgbUUlZTu1ZIw/8QQdQQeIIIPELFzVjvRCbU1RhDH82UF+rXGw4gc+os/lXainrwNXRt15NlaDw7bRpxcUFxaL53HOYWGss8N1V/wAVXyhsFmphrLW18wijHUBrzJ9TRqT6gq1dpvpkIqf4VZMlrWKh/FhxReYSGD+KCmPE9zpf/oUFiebWd2B8jMNvvuOMSUOH6AA+T+EyfvZ3D+jFGNXSO7mgqrnae6YTEOKnVViydoX4YtZDo34guUbX18o0I1ij4shHrBO87l8lV+5h5m4pzXxHPfsXX6vxDd5vlVVfMZHAdlo5Mb1NaAB1L5lvP7j/AIIMoTLeolq8vMMTzzSVE8lrpXyTSuLnvcYWEucTxJJOpKLayt4ZaYT/ANkUf/IYiD6d3L7wsabagOu0dmf/AHluH+Yesll3L7wsabaf/wC0bmf/AHluH+Yeg8xVjfRn9H7hfPTDk2ZeYgddLBHWPpLdYYpCxlS+PTyks7m6O3AToGAjUgknTga5FZ30T22fhfLywXHKrHd4pbBSyVZrbJca54jgL5NBLTveeDCXAPaXEA6uGo4ahOb0fGzv9VNj/F/Ono+Nnf6qbH+L+dSDg... (truncated)', true, 6),
('Canva', 'Design Tool', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADIAMgDASIAAhEBAxEB/8QAHgABAAIBBQEBAAAAAAAAAAAAAAgJCgEDBAUHBgL/xABREAABAwIDBAUGCwMIBwkAAAABAAIDBAUGBxEIEiExCVFSYZETFhlBlNEUIjJVVldxgaPS0xUjYhczQkVydrG0JDd1gqGzwThHU2Nzg4SSpP/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC1NERAREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQEWhOi4VZfbdb5PJ1VfTU8nPdlmaw+BKDnIuq867Mf62ofao/ennVZvnah9pj96DtUXVedVm+dqH2mP3p51Wb52ofaY/eg7VF1XnVZvnah9pj96edVm+dqH2mP3oO1RdV51Wb52ofaY/ennVZvnah9pj96DtUXVedVm+dqH2mP3p51Wb52ofaY/eg7VF1XnVZvnah9pj96edVm+dqH2mP3oO1RdV51Wb52ofaY/euTR3mguLy2lrKepc0akQyteQPuKDmItAdVqgIiICItOSDVERAXnOfufWFNnHLevxli+rdBQU5EcNPCA6erndruQxN1Grjoe4AEkgAr0UnQEqi3pWNoOrzZ2jq7ClLVOOG8Ga26CFrviPqyAamUjr3tIx3R95QfObR/ST5u573Sup7fe6nBGFHuIgs9jmMLzH6vLTt0fI46cdCG89G6KKdTXVNbM6aoqJZ5XHV0kjy5xPeStlANeSDXfd2j4pvu7R8U3Hdk+CbjuyfBA33do+Kb7u0fFNx3ZPgm47snwQN93aPim+7tHxTcd2T4JuO7J8EDfd2j4pvu7R8U3Hdk+CbjuyfBA33do+Kb7u0fFNx3ZPgm47snwQN93aPim+7tHxTcd2T4JuO7J8EDfd2j4rl2y819lrYqy31tTQ1UTg6OemmdG9hHIhzSCCuJuO7J8FoQRzQTv2TelUx9lNd6Cy5j1lVjrBZIifPUuD7nRt5b8cp4ygetkhJPqcFc7gnG1kzGwpa8S4buUF2slzgbUUlZTu1ZIw/8QQdQQeIIIPELFzVjvRCbU1RhDH82UF+rXGw4gc+os/lXainrwNXRt15NlaDw7bRpxcUFxaL53HOYWGss8N1V/wAVXyhsFmphrLW18wijHUBrzJ9TRqT6gq1dpvpkIqf4VZMlrWKh/FhxReYSGD+KCmPE9zpf/oUFiebWd2B8jMNvvuOMSUOH6AA+T+EyfvZ3D+jFGNXSO7mgqrnae6YTEOKnVViydoX4YtZDo34guUbX18o0I1ij4shHrBO87l8lV+5h5m4pzXxHPfsXX6vxDd5vlVVfMZHAdlo5Mb1NaAB1L5lvP7j/AIIMoTLeolq8vMMTzzSVE8lrpXyTSuLnvcYWEucTxJJOpKLayt4ZaYT/ANkUf/IYiD6d3L7wsabagOu0dmf/AHluH+Yesll3L7wsabaf/wC0bmf/AHluH+Yeg8xVjfRn9H7hfPTDk2ZeYgddLBHWPpLdYYpCxlS+PTyks7m6O3AToGAjUgknTga5FZ30T22fhfLywXHKrHd4pbBSyVZrbJca54jgL5NBLTveeDCXAPaXEA6uGo4ahOb0fGzv9VNj/F/Ono+Nnf6qbH+L+dSDg... (truncated)', true, 7),
('Microsoft Copilot', 'AI Assistant', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCADIAMgDASIAAhEBAxEB/8QAHQABAAEEAwEAAAAAAAAAAAAAAAUCBAcIAQMGCf/EAEsQAAEDAwEFBQUDBgoJBQAAAAEAAgMEBREGBxIhMVEIE0FhcRQigZGhFTLSQlJik5TRCRYXI0NWcoKisRgkMzZGVWSSwUVlg4Tw/8QAHAEAAQUBAQEAAAAAAAAAAAAAAAMEBQYHAggB/8QAPhEAAQMCAwUDCgMGBwAAAAAAAQACAwQFBhEhEjFBUdFhcaEHExYiMlOBkbHBFBVCNGKCkqLhFzNDRHLS8P/aAAwDAQACEQMRAD8A+qaIiEIiIhCIiIQiIiEIiIhCIiIQiIiEIiIhCIiIQiIiEIiIhCIiIQiIiEIiIhCIiIQiIiEIiIhCIiIQih9S6u05o+i+0NR3WGiiPBgecvkPRrRxcfQLzu13atZ9lOmnXWsDaivqCYqGj3sOmk6no0cyf3rSPVW0K+6xvMt+vtwknqZSd0bx3YmeDGDwA8la8O4WnvecrjsxDjxPYFRMW42hw7lTwt25jrlwaOZ+wW0d37VOn4ZjFYtP1NW0cpKiUQg/ABx+ajD2rJc/7nQ/t5/AtVjeHA5a45VH2u8cn4Wgx4GtjG5OYT2kn7LKJfKJf5HlzZQ0cg1v3C2qPavmB/wBzYf28/gT/AEr5v6mxft5/AtVDd/EuC4+2Ojkp6FWr3fi7qk/8QMQe/wD6W9FtSe1lMOWjIf28/gXB7Wkw/wCDIf28/gWqf2wTzeFSbsc8Cu/Qm0+68XdV99PsQ+//AKW/9Vtb/pazf1Mg/bz+BUntcSt56MhOf/cD+Bapm7HmT9Vj/bDtMn0rYRb7VN3d0uYLI5BxMUfJ7x0PHA8/RdxYGtUr9gR+LuqdUWNMSVkzYGT6n91u7+VbTa3/AIS3Sujap9si0K67V8RLZIaa44ZEej5CzAPkMleGj/hZJzOBJsMAjz/WH3seQMC+fu6+Uk8TnJ4nPP15q6p6Jrhl7ck+CnmeTvDzRk+In+J3VaHFe7hG0B0u0eeTei+tWxn+EE2IbVq6nsN3lrNHXqpeI4ae7bpp5nk4DWVLPcz5P3CfDK2bznkvgVHRCRgic0Fp4YIyPkvor/B9do+835h2H68uc1bVUtO6fT1XMS+R9PGPfpXvPEljcOYT+TvDPuhZ5jDAUdpgNfbiSwe006kdoPLv1VitF8fVSeYqBqdx5reFERZcrMiIiEIiIhCIiIQiIiEIrC/Xu26bs1ZfrxUtp6KghdPPI48GtaMlX61P7bm1J9LS0Oyy0VW7JUhtfdN3n3QOIoz6uBcfJoUpZrY+710dIzidTyHEqGv92ZZLfJWO3gaDm47h17FgPantTum1DV9XqS5ksgcTHQ0xPCnpwfdb6+JPiT5LyBr8ji8qIMhzxJKd6V6MpqSKjhbBEMmtGQXl2qqJKuZ1ROc3OJJPaVKmv6Z9Vx7efBxUV3pXHePS4aE3yClDcH9D81wa854khRneP6hN93iusmo0Un9oH85UmtJ47yjt9yF7l82mhCkDXPAw14BPXxWu+vb9JqbVtbVB5dDA808AzwEbDjI9Tk/FZf1ddn2bTdfXMeBIIjHH/bd7o/zz8Fgylpt7nxJOc9VJUDW5F6uuFaTIPqXDfoPuqqalzjgpanozge6FVR0oJHu8VMQUw5Fqcv... (truncated)', true, 8)
on conflict do nothing;

-- ============================================================
-- 5. education (2 entries)
-- ============================================================
insert into public.education (title, status, place, description, visible, sort_order) values
('BA, 2nd Year', 'Pursuing', 'IGNOU', 'Currently pursuing my Bachelor of Arts degree.', true, 1),
('Digital Marketing with AI', 'Currently Learning', 'Zed King Group of Institute', 'Learning modern digital marketing skills along with practical use of AI tools.', true, 2)
on conflict do nothing;

-- ============================================================
-- 6. projects (2 featured projects)
-- ============================================================
insert into public.projects (title, description, tag, image_url, live_url, view_url, visible, sort_order) values
('Candy Crush 3D',
 'A 3D match-3 arcade adventure with 120+ levels, daily rewards, a leaderboard, friends and in-game music.',
 'Game Development Project',
 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAN5AeADASIAAhEBAxEB/8QAHQAAAAcBAQEAAAAAAAAAAAAAAAECAwQFBgcICf/EAF8QAAEDAwICBAcICg8FCAIBBQEAAgMEBREGEiExE0FRYQcUFiJxkZIVMlJUVYGT4SMkQlNyg6GxwdEXMzQ1NkNERVZiY3OU0uIIJUZ0gjdkhJWio7LCs/AmGCdldfH/xAAbAQACAwEBAQAAAAAAAAAAAAABAgADBAUGB//EAEMRAAIBAgQDBAgEBQMDAgcAAAABAgMRBBIhMQUTQQYUUZEWIjJSU2FxoRVCgcEzQ7HR8CPh8TVUgiREBzZiY3KDov/aAAwDAQACEQMRAD8A4dHpmCRgcKibBGfehK8lofjM3shXNKPtdnoTuF01h4HMeIncofJaH4zN7IQ8lofjM3shX+ESndoA7xMofJaH4zN7IR+S0PxmX2Qr1BTu0Cd4mUXktD8Zl9kIeS0PxmX2Qr1DCndoE7xMovJaH4zL7IQ8lofjMvshXqGFO7QJ3iZReS0Pxmb2Qh5Kw/GZfZCvsIKd2gTvEykbpCN3Kqk9kIHSEY/lMvshXjXFqebJu5pXh4odYiTM2dJxD+Uy+yEXkpF8Zl9kLTFoKbcwhRUIEdaZnfJSL4zL7IRjScR/lMvshX+EAj3eAO8TKVujGO5VUnshON0IHcqt3shXkT8FTYJRlVSopbF0KzZlnaE286t/shI8iW/GpPZC2jsPHBRnNIKSNNMdzaMn5FN+NSeyEPItnxqT2QtSURTqlER1GZbyMZ8ak9kIeRzPjUnshagpJR5MQc2RmPI6P4zJ7ISXaSjbzqZfZC1BTUgyEyoRFdaRmvJWL4zL7IQ8lYfjM3shXx4IJ+7QKu8TKHyVh+MzeyEPJWH4zN7IV8gp3aBO8TKHyVh+MzeyEPJWH4zN7IV9hDCndoE7xMofJWH4zL7IQ8lYvjE3shX2EMKd2gTvEyh8lofjMvshDyVi+MTeyFfIKd2gTvEyh8lYvjE3shDyVh+MzeyFfIKd2gTvEyh8lYfjM3shDyVh+MzeyFfIKd2gTvEyh8lYfjM3shDyVh+MzeyFfIKd2gTvEyh8lYfjM3shDyVh+MzeyFfIKd2gTvEyh8lYfjM3shDyVh+My+yFfIKd2gTvEyh8lofjMvshDyVh+My+yFfYR4U7tAneJlB5Kw/GZfZCHkrF8Zl9kK/QU7vAneJlB5KxfGZfZCHkrD8Zl9kK/QU7vAneJlB5KxfGJvZCeZotkkDpRVSADPAtCuVOg/cD/wDqSToRSuh4V5N2ZV0o+12ehPYTdKPtdnoCfABWpbGZ7idqThPBiBiJUuSwyhhLLCDyRY7kQCUMJWE9R0ktfVw0kDd0s72xsHa4nAQk1FOT2QUruyI4CGF12q01oHQkVPS6g6SvuErNz8BzsdWQ0EYHZ18Fkr/p+03fUEFHohs9Y2WLfIzjtjOe13IY555Lk4XjFLEO8YtR6Sa0djbVwE6a1ab8FuZDCGFqLj4N9S2qjqayqoWNgpm73vbK08O0duE4zwXapeYwLe0B8fSBxlbgDsPf3LcsZQauprzKu5172yO/0MnhAHCtYtL3ea8PszKGU1zD50XwR2k8sd63dHoZ1r0JeW3S2wm5Dc6GQYc7... (truncated)',
 'https://candy-crush-3d-sweet-saga-162653362803.asia-southeast1.run.app/',
 '#',
 true, 1),
('Electro Hub',
 'A responsive electronics shop website for Narwana, with offers, product categories like mobiles, TVs and headphones, and Call Now and WhatsApp buttons.',
 'Website Development Project',
 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAROAeADASIAAhEBAxEB/8QAHQAAAQQDAQEAAAAAAAAAAAAAAQACAwUEBgcICf/EAGIQAAEDAwIDAwYHCgYNCgUEAwEAAgMEBREGIQcSMRNBURQiMmFxkQgVFlJTgZIjM0JUVXKhscHRF0NzdLLCJDREYmNkgoOTlKKz4RglJzU2N0VW0uImZZWj8UZ1hIXwpMP/xAAbAQADAQEBAQEAAAAAAAAAAAAAAQIDBAUGB//EADcRAAICAQMDAwMCBAYBBQEAAAABAhEDBBIxEyFRBRRBIjJSYZEGFSNxM0KBscHRJBZTYqHx8P/aAAwDAQACEQMRAD8A8/fFEf5RovtpfFEf5RovtqtSXR00Y7iz+KGflGi+2l8UM/KNF9tVmEcI6aFuLL4oZ+UaL7aXxQz8o0X21W4Sx6kdNBuLL4oZ+UaL7aXxRH+UaL7arcBLCOmG4svihn5RovtpfFDPyjRfbVYijpoNxZfFDPyjRfbS+KGflGi+2q1JHTQbiy+KGflGi+2l8UM/KNF9tVqSNiDcWXxQz8o0X20vihn5RovtqtSRsQbiy+KGflGi+2l8UM/KNF9tVqSNiDcWXxQz8o0X20vihn5RovtqtSRsQbiy+KGflGi+2l8UM/KNF9tVqSNiDcWXxQz8o0X20vihn5RovtqtSR00G4svihn5RovtpfFDPyjRfbVakjphuLL4oZ+UaL7aXxQz8o0X21WpI2INxZfFDPyjRfbS+KGflGi+2q1JGxBuLL4oZ+UaL7aXxQz8o0X21WpI2INxZfFDPyjRfbS+KGflGi+2q1JGxD3Fl8UM/KNF9tL4oZ+UaL7arUkbEG4svihn5RovtpfFDPyjRfbVakjYhbiy+KGflGi+2l8UM/KNF9tVqSNiDcWXxQz8o0X20vihn5RovtqtSRsQbiy+KGflGi+2l8UM/KNF9tVqIRsQbix+KGflGi+2l8UM/KNF9tV6SWxD3Fh8UM/KNF9tL4oZ+UaL7ar0k9iDcWHxOz8o0X20vidn5Ro/tqvCKNiCzP8Aidn5RovtpfE7PyjRfbWAkjYgsz/idn5RovtpfE7PyjRfbWAklsQWZ/xOz8o0X20vidn5RovtrASRsQWZ/wATs/KNF9tL4nZ+UaL7awEsI2ILM/4nZ+UaL7aPxM38oUePz1gYUg+9j2n9iFBA5GMkknALUgQCIB7lYWSzTXmtbTxbDq956NHiujW3Strt8bWimZM8dZJRkn9y9bQ+lZdUty7I4dVroYOz7s5XyHwKXZnwK7O210P4nB9gKRtrofxOn+wF6D/h6S/znmy9civ8pxMsI6goELuBs1ukbyvoaZwPjGFq2qeH8LqZ9XaWFkjBzOg6hw9XrXHqPRsmOO6LsvT+u4sk1CSqzm+EE9zSCQdimrxmj3ExJIZwUVLGJJJJACSSSQAkkkkAJJJJACSSSQAkkkkwEkkkgBJJJIASSSSVAJJJJAxJJJIASSSSAEkkkgBJJJIASSSSAEkEkggApJJIASSSSAEEUAj1QNDmtLvYndmPFOAwMIqkhWM7P1pdmPFPSTpCsZ2frS7P1p6SKQWROaWoBTHcbqLookqKTEnj72Paf2JiePvY9p/YkuRPgxwE9o3TQFK0LWKJZ0HQNI2O1SVGPPlkIJ9Q2wtqaFr+hh/zCz+Uf+tbG0ZX6HoKhpYV4PjdfNvNL+49o... (truncated)',
 'https://electrohub-wy7e.vercel.app/',
 '#',
 true, 2)
on conflict do nothing;

-- ============================================================
-- 7. faqs (7 FAQs)
-- ============================================================
insert into public.faqs (question, answer, visible, sort_order) values
('Who is Soniya Dhull?',
 'I''m a BA (2nd Year) student who is also learning Digital Marketing with AI. I''m interested in AI, creativity, technology, website development and digital marketing, and I love turning ideas into digital projects.',
 true, 1),
('What are you studying right now?',
 'I''m pursuing my BA (2nd Year) and, alongside it, learning Digital Marketing with AI.',
 true, 2),
('What skills do you have?',
 'Digital Marketing, SEO, Social Media Marketing, Content Creation, Prompt Engineering, AI Tools, Website Development, Game Development, Graphic Designing, Video Editing and Creative Thinking. You can see them all in the <a href="#skills">Skills</a> section.',
 true, 3),
('Which AI and digital tools do you use?',
 'ChatGPT, Claude, Gemini, Google AI Studio, Google Flow, CapCut, Canva and Microsoft Copilot. I enjoy exploring new AI tools and using them in my projects.',
 true, 4),
('What kind of projects have you worked on?',
 'Website development, game development, AI video creation and product advertisement projects. My live game <b>Candy Crush 3D</b> and my <b>Electro Hub</b> website are in the <a href="#projects">Projects</a> section.',
 true, 5),
('What are your goals?',
 'I want to build a career in Digital Marketing, AI and creative technology, using AI and creativity to build meaningful brands, engaging content and useful digital experiences.',
 true, 6),
('How can I contact you or ask something?',
 'Use the <a href="#hello">Say Hello</a> form at the bottom of this page to send me your name and question. You can also reach me through the email, LinkedIn and GitHub links in the <a href="#contact">Contact</a> section.',
 true, 7)
on conflict do nothing;