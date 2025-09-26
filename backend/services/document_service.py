import PyPDF2
import docx
from io import BytesIO
from typing import Optional


class DocumentService:
    @staticmethod
    def extract_text_from_pdf(file_content: bytes) -> Optional[str]:
        """Extract text from PDF file"""
        try:
            pdf_file = BytesIO(file_content)
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            
            return text.strip()
        except Exception as e:
            print(f"Error extracting PDF text: {e}")
            return None
    
    @staticmethod
    def extract_text_from_docx(file_content: bytes) -> Optional[str]:
        """Extract text from DOCX file"""
        try:
            docx_file = BytesIO(file_content)
            doc = docx.Document(docx_file)
            
            text = ""
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            
            return text.strip()
        except Exception as e:
            print(f"Error extracting DOCX text: {e}")
            return None
    
    @staticmethod
    def extract_text_from_file(filename: str, file_content: bytes) -> Optional[str]:
        """Extract text from file based on extension"""
        if filename.lower().endswith('.pdf'):
            return DocumentService.extract_text_from_pdf(file_content)
        elif filename.lower().endswith('.docx'):
            return DocumentService.extract_text_from_docx(file_content)
        else:
            return None