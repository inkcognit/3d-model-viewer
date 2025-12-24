console.log('=== ПРОСТОЙ MODEL-VIEWER.JS ===');

// Упрощенный 3D просмотрщик с предметом в центре
class Simple3DViewer {
    constructor(containerId) {
        console.log('🔄 Создание Simple3DViewer для:', containerId);

        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('❌ Контейнер не найден');
            return;
        }

        console.log('✅ Контейнер найден');

        this.model = null;
        this.autoRotate = false;

        try {
            // 1. Проверка Three.js
            if (typeof THREE === 'undefined') {
                throw new Error('Three.js не загружен');
            }

            // 2. Создаем сцену
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x1a1a2e);

            // 3. Камера
            this.camera = new THREE.PerspectiveCamera(
                75,
                this.container.clientWidth / this.container.clientHeight,
                0.1,
                1000
            );
            this.camera.position.z = 5;

            // 4. Рендерер
            this.renderer = new THREE.WebGLRenderer({ antialias: true });
            this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
            this.container.appendChild(this.renderer.domElement);

            // 5. Освещение
            this.setupLighting();

            // 6. OrbitControls
            if (typeof THREE.OrbitControls !== 'undefined') {
                this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
                this.setupOrbitControls();
                console.log('✅ OrbitControls созданы');
            }

            // 7. Создаем КРАСНЫЙ куб (чтобы было видно)
            this.createDefaultCube();

            // 8. Запускаем анимацию
            this.animate();

            // 9. Обработчик изменения размера окна
            window.addEventListener('resize', () => this.onWindowResize());

            console.log('✅ 3D сцена создана! Должен быть КРАСНЫЙ куб');

        } catch (error) {
            console.error('❌ Ошибка создания 3D сцены:', error);
            this.container.innerHTML = `
                <div style="
                    color: white;
                    padding: 30px;
                    text-align: center;
                    background: rgba(255, 0, 0, 0.2);
                    border-radius: 10px;
                    margin: 20px;
                ">
                    <h3>🚨 Ошибка 3D</h3>
                    <p>${error.message}</p>
                    <p>Three.js: ${typeof THREE}</p>
                </div>
            `;
        }
    }

    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 7);
        this.scene.add(directionalLight);

        // Дополнительный свет для лучшей видимости
        const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
        backLight.position.set(-5, -5, -5);
        this.scene.add(backLight);
    }

    setupOrbitControls() {
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.maxPolarAngle = Math.PI;
        this.controls.minDistance = 1;
        this.controls.maxDistance = 100;

        // Центром всегда будет начало координат (0,0,0)
        this.controls.target.set(0, 0, 0);
    }

    createDefaultCube() {
        const geometry = new THREE.BoxGeometry(2, 2, 2);
        const material = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            metalness: 0.3,
            roughness: 0.4
        });

        this.cube = new THREE.Mesh(geometry, material);
        // Куб уже в центре (0,0,0)
        this.scene.add(this.cube);
    }

    onWindowResize() {
        if (this.camera && this.renderer) {
            this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Вращение модели если включен автоповорот
        if (this.model && this.autoRotate) {
            this.model.rotation.y += 0.005;
        }

        // Вращение куба если включен автоповорот
        if (this.cube && this.autoRotate && !this.model) {
            this.cube.rotation.y += 0.005;
        }

        // Обновляем контролы
        if (this.controls) {
            this.controls.update();
        }

        // Рендерим
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    // Функция для центрирования модели
    // Улучшенная функция для центрирования модели
    centerModel(model) {
        console.log('🎯 Центрирование модели...');

        // Сначала сбрасываем все трансформации
        model.position.set(0, 0, 0);
        model.rotation.set(0, 0, 0);
        model.scale.set(1, 1, 1);

        // Обновляем матрицу трансформации
        model.updateMatrixWorld(true);

        // Создаем Bounding Box для всей модели
        const box = new THREE.Box3().setFromObject(model);

        // Получаем центр модели
        const center = box.getCenter(new THREE.Vector3());

        // Получаем размеры модели
        const size = box.getSize(new THREE.Vector3());

        console.log('📐 Центр модели до коррекции:', center);
        console.log('📏 Размер модели:', size);

        // Если модель уже близко к центру (в пределах небольшого радиуса), не двигаем её
        if (center.length() < 0.1) {
            console.log('✅ Модель уже близко к центру, пропускаем коррекцию');
        } else {
            // Смещаем модель так, чтобы её центр был в (0,0,0)
            model.position.x = -center.x;
            model.position.y = -center.y;
            model.position.z = -center.z;
        }

        // Вычисляем масштаб чтобы модель помещалась в кадр
        const maxDim = Math.max(size.x, size.y, size.z);
        let scale = 1;

        if (maxDim > 10) {
            scale = 10 / maxDim;
        } else if (maxDim < 1) {
            scale = 1 / maxDim;
        }

        // Применяем масштаб ко всей модели
        model.scale.setScalar(scale);

        // Обновляем матрицу после трансформации
        model.updateMatrixWorld(true);

        // Проверяем результат
        box.setFromObject(model);
        const newCenter = box.getCenter(new THREE.Vector3());

        console.log('✅ Центр модели после коррекции:', newCenter);
        console.log('✅ Масштаб:', scale);
        console.log('✅ Смещение от центра:', newCenter.length().toFixed(4));

        return { size, scale, originalCenter: center, correctedCenter: newCenter };
    }

    loadModel(url, name, description) {
        console.log('🔄 Загрузка модели:', url);

        if (typeof THREE.GLTFLoader === 'undefined') {
            console.error('❌ GLTFLoader не доступен');
            return;
        }

        const loader = new THREE.GLTFLoader();

        loader.load(
            url,
            (gltf) => {
                console.log('✅ Модель загружена:', name);

                // Удаляем старый куб
                if (this.cube) {
                    this.scene.remove(this.cube);
                    this.cube = null;
                }

                // Удаляем предыдущую модель
                if (this.model) {
                    this.scene.remove(this.model);
                }

                // Добавляем новую модель
                this.model = gltf.scene;

                // Настраиваем модель
                this.model.traverse((node) => {
                    if (node.isMesh) {
                        node.castShadow = true;
                        node.receiveShadow = true;

                        // Улучшаем отображение материалов
                        if (node.material) {
                            node.material.needsUpdate = true;
                        }
                    }
                });

                // Сбрасываем трансформацию
                this.model.position.set(0, 0, 0);
                this.model.rotation.set(0, 0, 0);
                this.model.scale.set(1, 1, 1);

                // Центрируем модель В ЦЕНТРЕ СЦЕНЫ (0,0,0)
                const modelInfo = this.centerModel(this.model);

                this.scene.add(this.model);

                // Сбрасываем камеру чтобы модель была в центре
                if (this.controls) {
                    this.controls.reset();
                    this.controls.target.set(0, 0, 0); // Центр сцены

                    // Настраиваем камеру в зависимости от размера модели
                    const distance = Math.max(modelInfo.size.length() * 1.5, 5);
                    this.camera.position.set(0, distance * 0.3, distance);
                    this.camera.lookAt(0, 0, 0);

                    this.controls.update();
                }

                console.log(`✅ Модель "${name}" загружена и отцентрирована`);

            },
            (xhr) => {
                const percent = (xhr.loaded / xhr.total * 100).toFixed(1);
                console.log(`${percent}%`);
            },
            (error) => {
                console.error('❌ Ошибка загрузки:', error);
                alert(`❌ Ошибка загрузки модели: ${error.message}`);
            }
        );
    }

    toggleAutoRotate() {
        this.autoRotate = !this.autoRotate;
        console.log('Автоповорот:', this.autoRotate ? 'включен' : 'выключен');
        return this.autoRotate;
    }
}

// Экспортируем
window.ModelViewer = Simple3DViewer;
console.log('✅ Simple3DViewer готов');