import type { FeriaName } from '@/types/programa';

export type User= {
    id: number;
    name: string;
    email: string;
    password: string;
    role: string;
    created_at: Date;   
};
export type Escenarios={
    id: number;
    name:string;
    feria?: string;
    created_at: Date; 

}
export type Dia={
    id: number;
    name_esp: string;
    name_eng: string;
    created_at: Date; 
}

export type Exhibitor = {
    id: number;
    name: string;
    lastname: string;
    email: string;    
    position: string;
    nationality: string;
};

export type Ponentes = {
    id: number;
    uuid?: string;
    speaker_name?: string;
    position?: string;
    position_esp?: string;
    position_eng?: string;
    company?: string;
    company_eng?: string;
    feria?: FeriaName | null;
    email?: string;
    bio_esp?: string;
    bio_eng?: string;
    photo?: string;
    impresiones?: number;
    estatus?: number;
    name?: string;
    lastname?: string;
    companny?: string;
    categoria?: string;
    escenario?: string;
    event?: string;
};

export type Lead = {
    id?: number;
    uuid: string;
    name: string;
    paternSurname?: string;
    lastname?: string;
    email: string;
    phone: string;    
    nationality?: string;
    company: string;
    position: string;
    country: string;
    municipality: string;
    state: string;
    city?: string;
    postalCode?: string;
    notes?: string;
    created_at: Date; 
};
