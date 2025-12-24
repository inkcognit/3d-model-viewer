console.log('=== ПРОСТОЙ MAIN.JS ===');

let viewer = null;

// Функция форматирования размера файла
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Функция загрузки моделей с сервера
async function loadModelsFromServer() {
    console.log('🔄 Загрузка списка моделей...');

    try {
        const response = await fetch('http://localhost:8080/api/models');
        const data = await response.json();

        console.log('✅ Ответ от сервера:', data);

        const container = document.getElementById('models-container');

        if (!data.success || !data.data || data.data.length === 0) {
            container.innerHTML = `
                <div class="no-models">
                    📭 Моделей пока нет
                </div>
            `;
            return;
        }

        // Очищаем контейнер
        container.innerHTML = '';

        // Создаем карточки для каждой модели
        data.data.forEach(model => {
            const card = document.createElement('div');
            card.className = 'model-card';
            card.innerHTML = `
                <h4>${model.name}</h4>
                <p>${model.description}</p>
                <small>Размер: ${formatFileSize(model.fileSize)}</small>
                <br>
                <small>${new Date(model.createdAt).toLocaleDateString()}</small>
            `;

            // Обработчик клика по карточке
            card.addEventListener('click', () => {
                console.log('🎯 Выбрана модель:', model.name);

                // Убираем выделение у всех карточек
                document.querySelectorAll('.model-card').forEach(c => {
                    c.classList.remove('active');
                });

                // Выделяем текущую
                card.classList.add('active');

                // Загружаем модель в просмотрщик
                if (viewer && viewer.loadModel) {
                    const fileUrl = `http://localhost:8080/api/models/file/${model.filename}`;
                    console.log('📥 Загрузка модели по URL:', fileUrl);

                    viewer.loadModel(
                        fileUrl,
                        model.name,
                        model.description
                    );

                    // Обновляем информацию о модели
                    document.getElementById('model-name').textContent = model.name;
                    document.getElementById('model-description').textContent = model.description;
                    document.getElementById('model-size').textContent = `Размер: ${formatFileSize(model.fileSize)}`;
                }
            });

            container.appendChild(card);
        });

    } catch (error) {
        console.error('❌ Ошибка загрузки моделей:', error);
        const container = document.getElementById('models-container');
        container.innerHTML = `
            <div class="error">
                ❌ Ошибка загрузки моделей: ${error.message}
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ DOM готов');

    // 1. Создаем 3D просмотрщик
    try {
        viewer = new ModelViewer('model-viewer');
        console.log('✅ 3D просмотрщик создан');
    } catch (error) {
        console.error('❌ Ошибка:', error);
        return;
    }

    // 2. Кнопка сброса вида
    document.getElementById('reset-view')?.addEventListener('click', () => {
        console.log('🎯 Сброс вида');
        if (viewer && viewer.controls) {
            viewer.controls.reset();
            // Камера возвращается к изначальному виду с моделью в центре
        }
    });

    // 3. Кнопка вращения
    document.getElementById('toggle-rotation')?.addEventListener('click', function() {
        console.log('🎯 Переключение вращения');

        if (viewer) {
            const isRotating = viewer.toggleAutoRotate();

            this.textContent = isRotating
                ? '⏸️ Вращение: Вкл'
                : '⏸️ Вращение: Выкл';
        }
    });

    // 4. Тестовая кнопка для загрузки модели
    const testBtn = document.createElement('button');
    testBtn.textContent = '🦆 Тест: Загрузить утку';
    testBtn.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 20px;
        background: #4CAF50;
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        z-index: 1000;
        font-weight: bold;
        font-size: 14px;
    `;

    testBtn.addEventListener('click', function() {
        console.log('🔄 Тестовая загрузка модели...');

        if (!viewer) {
            alert('❌ 3D просмотрщик не инициализирован');
            return;
        }

        const testUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb';

        viewer.loadModel(
            testUrl,
            'Тестовая утка 🦆',
            '3D модель для проверки работы'
        );
    });

    document.body.appendChild(testBtn);
    console.log('✅ Тестовая кнопка добавлена');

    // 5. Обновление списка моделей
    document.getElementById('refresh-models')?.addEventListener('click', () => {
        console.log('🔄 Обновление списка моделей...');
        loadModelsFromServer();
    });

    // 6. Загрузка списка моделей при запуске
    loadModelsFromServer();

    // 7. Обработчик формы загрузки
    document.getElementById('upload-form')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('📤 Начало загрузки модели...');

        const name = document.getElementById('model-name-input').value;
        const description = document.getElementById('model-description-input').value;
        const fileInput = document.getElementById('model-file');
        const file = fileInput.files[0];

        if (!file) {
            alert('❌ Выберите файл модели');
            return;
        }

        if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
            alert('❌ Поддерживаются только .glb и .gltf файлы');
            return;
        }

        console.log('📝 Данные:', { name, description, file: file.name, size: file.size });

        const formData = new FormData();
        formData.append('name', name);
        formData.append('description', description);
        formData.append('file', file);

        try {
            const uploadBtn = document.querySelector('.btn-upload');
            const originalText = uploadBtn.innerHTML;
            uploadBtn.innerHTML = '⏳ Загрузка...';
            uploadBtn.disabled = true;

            const response = await fetch('http://localhost:8080/api/models/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            console.log('📨 Ответ сервера:', result);

            if (result.success) {
                alert('✅ Модель успешно загружена!');

                document.getElementById('upload-form').reset();
                loadModelsFromServer();

            } else {
                alert(`❌ Ошибка: ${result.error || 'Неизвестная ошибка'}`);
            }

        } catch (error) {
            console.error('❌ Ошибка загрузки:', error);
            alert('❌ Ошибка при загрузке модели: ' + error.message);
        } finally {
            const uploadBtn = document.querySelector('.btn-upload');
            uploadBtn.innerHTML = '📤 Загрузить модель';
            uploadBtn.disabled = false;
        }
    });

    console.log('🎉 Приложение готово!');
});