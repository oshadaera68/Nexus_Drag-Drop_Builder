export type ComponentType = 'navbar' | 'hero' | 'features' | 'cta' | 'footer' | 'text' | 'image' | 'spacer';

export interface ComponentInstance {
  id: string;
  type: ComponentType;
  props: Record<string, any>;
}

export interface PageState {
  components: ComponentInstance[];
}

export interface LibraryComponent {
  id: string;
  name: string;
  type: ComponentType;
  props: Record<string, any>;
  savedAt: number;
}

export interface ViewportType {
  name: string;
  width: string;
  icon: string;
}
