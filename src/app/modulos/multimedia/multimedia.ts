import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

interface MultimediaItem {
  id: string;
  title: string;
  description: string;
  type: 'image' | 'video';
  url: string; // Base64 data URL
  fileName: string;
  fileSize: number;
  category: string;
  page: string; // Página donde se usa
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-multimedia',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './multimedia.html',
  styleUrl: './multimedia.css'
})
export class MultimediaComponent implements OnInit, AfterViewInit {
  private readonly STORAGE_KEY = 'handtalk_multimedia';
  
  items: MultimediaItem[] = [];
  filteredItems: MultimediaItem[] = [];
  currentUser: string | null = null;
  errorMessage: string = '';
  successMessage: string = '';

  @ViewChild('fileInput', { static: false }) fileInput!: ElementRef<HTMLInputElement>;

  // Formulario
  showForm: boolean = false;
  isEditing: boolean = false;
  editingId: string = '';
  formTitle: string = '';
  formDescription: string = '';
  formType: 'image' | 'video' = 'image';
  formCategory: string = 'general';
  formPage: string = 'general';
  formFile: File | null = null;
  formPreview: string = '';
  formFileName: string = '';

  // Filtros
  filterType: 'all' | 'image' | 'video' = 'all';
  filterCategory: string = 'all';
  filterPage: string = 'all';
  searchTerm: string = '';

  // Categorías y páginas disponibles
  categories = [
    { value: 'general', label: 'General' },
    { value: 'modulos', label: 'Módulos de Aprendizaje' },
    { value: 'ayuda', label: 'Ayuda y Soporte' },
    { value: 'dashboard', label: 'Dashboard' },
    { value: 'login', label: 'Login/Registro' },
    { value: 'otros', label: 'Otros' }
  ];

  pages = [
    { value: 'general', label: 'General (Todas las páginas)' },
    { value: 'letras', label: 'Módulo Letras' },
    { value: 'numeros', label: 'Módulo Números' },
    { value: 'dias', label: 'Módulo Días' },
    { value: 'meses', label: 'Módulo Meses' },
    { value: 'palabras', label: 'Módulo Palabras' },
    { value: 'traductor', label: 'Traductor' },
    { value: 'dashboard', label: 'Dashboard' },
    { value: 'ayuda', label: 'Centro de Ayuda' },
    { value: 'seguridad', label: 'Seguridad' },
    { value: 'configuracion', label: 'Configuración' },
    { value: 'login', label: 'Login' },
    { value: 'registro', label: 'Registro' }
  ];

  constructor(
    @Inject(AuthService) private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/modulos/letra']);
      return;
    }

    this.currentUser = this.authService.getUsername();
    this.loadItems();
  }

  ngAfterViewInit(): void {
    // Agregar event listeners a los elementos de filtro
    setTimeout(() => {
      // Input de búsqueda
      const searchInput = document.getElementById('searchInput') as HTMLInputElement;
      if (searchInput) {
        searchInput.addEventListener('input', () => {
          this.onFilterChange();
        });
      }

      // Select de tipo
      const filterType = document.getElementById('filterType') as HTMLSelectElement;
      if (filterType) {
        filterType.addEventListener('change', () => {
          this.onFilterChange();
        });
      }

      // Select de categoría
      const filterCategory = document.getElementById('filterCategory') as HTMLSelectElement;
      if (filterCategory) {
        filterCategory.addEventListener('change', () => {
          this.onFilterChange();
        });
      }

      // Select de página
      const filterPage = document.getElementById('filterPage') as HTMLSelectElement;
      if (filterPage) {
        filterPage.addEventListener('change', () => {
          this.onFilterChange();
        });
      }

      // Input de archivo
      if (this.fileInput?.nativeElement) {
        this.fileInput.nativeElement.addEventListener('change', (event) => {
          this.onFileSelected(event);
        });
      }
    }, 0);
  }

  loadItems(): void {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      try {
        this.items = JSON.parse(stored);
      } catch {
        this.items = [];
      }
    } else {
      this.items = [];
    }
    this.applyFilters();
  }

  saveItems(): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.items));
  }

  applyFilters(): void {
    this.filteredItems = this.items.filter(item => {
      // Filtro por tipo
      if (this.filterType !== 'all' && item.type !== this.filterType) {
        return false;
      }

      // Filtro por categoría
      if (this.filterCategory !== 'all' && item.category !== this.filterCategory) {
        return false;
      }

      // Filtro por página
      if (this.filterPage !== 'all' && item.page !== this.filterPage) {
        return false;
      }

      // Búsqueda por texto
      if (this.searchTerm) {
        const search = this.searchTerm.toLowerCase();
        return item.title.toLowerCase().includes(search) ||
               item.description.toLowerCase().includes(search) ||
               item.fileName.toLowerCase().includes(search);
      }

      return true;
    });
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.formFile = file;
      this.formFileName = file.name;

      // Validar tipo de archivo
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (!isImage && !isVideo) {
        this.errorMessage = 'Solo se permiten archivos de imagen o video';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
      }

      // Validar tamaño (máximo 10MB)
      if (file.size > 10 * 1024 * 1024) {
        this.errorMessage = 'El archivo es demasiado grande. Máximo 10MB';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
      }

      // Leer archivo como base64
      const reader = new FileReader();
      reader.onload = (e) => {
        this.formPreview = e.target?.result as string;
        this.formType = isImage ? 'image' : 'video';
      };
      reader.readAsDataURL(file);
    }
  }

  openAddForm(): void {
    this.isEditing = false;
    this.editingId = '';
    this.formTitle = '';
    this.formDescription = '';
    this.formType = 'image';
    this.formCategory = 'general';
    this.formPage = 'general';
    this.formFile = null;
    this.formPreview = '';
    this.formFileName = '';
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditForm(item: MultimediaItem): void {
    this.isEditing = true;
    this.editingId = item.id;
    this.formTitle = item.title;
    this.formDescription = item.description;
    this.formType = item.type;
    this.formCategory = item.category;
    this.formPage = item.page;
    this.formPreview = item.url;
    this.formFileName = item.fileName;
    this.formFile = null;
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeForm(): void {
    this.showForm = false;
    this.isEditing = false;
    this.editingId = '';
    this.formTitle = '';
    this.formDescription = '';
    this.formType = 'image';
    this.formCategory = 'general';
    this.formPage = 'general';
    this.formFile = null;
    this.formPreview = '';
    this.formFileName = '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  saveItem(): void {
    this.errorMessage = '';
    this.successMessage = '';

    // Validaciones
    if (!this.formTitle.trim()) {
      this.errorMessage = 'El título es obligatorio';
      return;
    }

    if (this.isEditing) {
      // Actualizar item existente
      const index = this.items.findIndex(item => item.id === this.editingId);
      if (index !== -1) {
        const updatedItem: MultimediaItem = {
          ...this.items[index],
          title: this.formTitle,
          description: this.formDescription,
          type: this.formType,
          category: this.formCategory,
          page: this.formPage,
          updatedAt: new Date().toISOString()
        };

        // Si hay un nuevo archivo, actualizar
        if (this.formFile && this.formPreview) {
          updatedItem.url = this.formPreview;
          updatedItem.fileName = this.formFileName;
          updatedItem.fileSize = this.formFile.size;
        }

        this.items[index] = updatedItem;
        this.saveItems();
        this.loadItems();
        this.successMessage = 'Contenido actualizado exitosamente';
        setTimeout(() => {
          this.closeForm();
          this.successMessage = '';
        }, 1500);
      }
    } else {
      // Crear nuevo item
      if (!this.formFile || !this.formPreview) {
        this.errorMessage = 'Debes seleccionar un archivo';
        return;
      }

      const newItem: MultimediaItem = {
        id: Date.now().toString(),
        title: this.formTitle,
        description: this.formDescription,
        type: this.formType,
        url: this.formPreview,
        fileName: this.formFileName,
        fileSize: this.formFile.size,
        category: this.formCategory,
        page: this.formPage,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.items.push(newItem);
      this.saveItems();
      this.loadItems();
      this.successMessage = 'Contenido agregado exitosamente';
      setTimeout(() => {
        this.closeForm();
        this.successMessage = '';
      }, 1500);
    }
  }

  deleteItem(id: string): void {
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    if (confirm(`¿Estás seguro de que deseas eliminar "${item.title}"?`)) {
      this.items = this.items.filter(i => i.id !== id);
      this.saveItems();
      this.loadItems();
      this.successMessage = 'Contenido eliminado exitosamente';
      setTimeout(() => this.successMessage = '', 3000);
    }
  }

  getFileSize(size: number): string {
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(2) + ' KB';
    return (size / (1024 * 1024)).toFixed(2) + ' MB';
  }

  getTypeIcon(type: string): string {
    return type === 'image' ? '🖼️' : '🎥';
  }

  copyUrl(url: string): void {
    navigator.clipboard.writeText(url).then(() => {
      this.successMessage = 'URL copiada al portapapeles';
      setTimeout(() => this.successMessage = '', 2000);
    });
  }
}

